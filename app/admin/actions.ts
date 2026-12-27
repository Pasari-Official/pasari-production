"use server";
import { AuthError, requireStaff, type StaffSession } from "@/lib/db/auth";
import { isDbConfigured } from "@/lib/db/config";
import { query } from "@/lib/db/pool";
import type { Permission } from "@/lib/rbac";
import type { ActionResult } from "@/lib/admin-types";
import { resolveB2BPrice, type PricingRule, type VolumeRule } from "@/lib/pricing";
import { createPriceApprovalBatch, createPriceSnapshot, type CommercialInvoice, type Quote, type SalesOrder } from "@/lib/commerce-workflow";
import { jakartaNow } from "@/lib/orders";
import { localDate } from "@/lib/checkout-utils";

// ---------- plumbing ----------
const SAFE_CODES = new Set(["42501", "P0001", "P0002", "22023", "23514", "40001"]);
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const today = () => localDate(jakartaNow());
const addDays = (iso: string, d: number) => { const t = new Date(`${iso}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
const endOfMonth = (iso: string) => { const [y, m] = iso.split("-").map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

function dbFail(error: { code?: string; message?: string }, fallback: string) {
  if (error.code && SAFE_CODES.has(error.code)) return fail(error.message || fallback);
  if (error.code === "23505") return fail("Data yang sama sudah ada atau dokumen sudah pernah dibuat.");
  console.error("[admin action] database error", { code: error.code, message: error.message });
  return fail(fallback);
}

async function guarded<T>(permission: Permission, run: (s: StaffSession) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (!isDbConfigured()) return fail("Mode demo: database Postgres belum dikonfigurasi, perubahan tidak disimpan.");
  try { return await run(await requireStaff(permission)); }
  catch (e) {
    if (e instanceof AuthError) return fail(e.message);
    const pgErr = e as { code?: string; message?: string };
    if (pgErr?.code) return dbFail(pgErr, "Terjadi kesalahan pada database. Silakan coba lagi.");
    console.error("[admin action] unexpected", e);
    return fail("Terjadi kesalahan pada server. Silakan coba lagi.");
  }
}

const isSku = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9\-_.]{2,40}$/.test(v);
const isMoney = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 2_000_000_000;

// ---------- pricing approvals ----------
export async function submitDailyPrices(values: Record<string, number>): Promise<ActionResult<{ id: string }>> {
  return guarded("price:manage", async (s) => {
    const entries = Object.entries(values ?? {});
    if (!entries.length || entries.length > 200 || entries.some(([k, v]) => !isSku(k) || !isMoney(v))) return fail("Data harga tidak valid.");
    const skus = entries.map(([k]) => k);
    const { rows } = await query<{ sku: string; cost: number | null }>(
      `SELECT p.sku, pi.cost
       FROM public.products p
       LEFT JOIN public.product_internal pi ON pi.product_id = p.id
       WHERE p.sku = ANY($1::text[])`,
      [skus]
    );
    if (rows.length !== entries.length) return fail("Ada SKU yang tidak ditemukan.");
    const costs: Record<string, number> = {};
    for (const r of rows) {
      if (r.cost != null) costs[r.sku] = r.cost;
    }
    try { createPriceApprovalBatch("pending", values, costs, new Date().toISOString()); } catch (e) { return fail(e instanceof Error ? e.message : "Harga tidak valid."); }
    const lowest = Math.min(...entries.map(([sku, price]) => (costs[sku] ? ((price - costs[sku]) / price) * 100 : 100)));
    const { rows: reqRows } = await query<{ req: { id: string } }>(
      "SELECT public.submit_price_change($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::jsonb) AS req",
      [
        s.userId,
        "daily_price",
        `Update harga harian · ${entries.length} SKU`,
        `${entries.length} SKU · Harga grosir`,
        lowest < 8 ? `Margin terendah ${lowest.toFixed(1)}% (di bawah 8%)` : `Margin terendah ${lowest.toFixed(1)}%`,
        JSON.stringify({ values }),
      ]
    );
    return { ok: true, data: { id: reqRows[0].req.id } };
  });
}

export async function submitContractPrice(input: { customerCode: string; sku: string; price: number }): Promise<ActionResult<{ id: string }>> {
  return guarded("price:manage", async (s) => {
    if (typeof input?.customerCode !== "string" || !/^B2B-\d{3,6}$/.test(input.customerCode) || !isSku(input.sku) || !isMoney(input.price)) return fail("Data harga kontrak tidak valid.");
    const { rows } = await query<{ sku: string; cost: number | null }>(
      `SELECT p.sku, pi.cost
       FROM public.products p
       LEFT JOIN public.product_internal pi ON pi.product_id = p.id
       WHERE p.sku = $1
       LIMIT 1`,
      [input.sku]
    );
    if (!rows.length) return fail("SKU tidak ditemukan.");
    const cost = rows[0].cost;
    if (cost != null && input.price < cost) return fail("Harga kontrak berada di bawah harga modal.");
    const margin = cost ? ((input.price - cost) / input.price) * 100 : 100;
    const { rows: reqRows } = await query<{ req: { id: string } }>(
      "SELECT public.submit_price_change($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::jsonb) AS req",
      [
        s.userId,
        "contract_price",
        `Aktivasi harga kontrak: ${input.customerCode}|${input.sku}`,
        `${input.customerCode} · ${input.sku}`,
        margin < 8 ? `Margin ${margin.toFixed(1)}% (di bawah 8%)` : `Margin ${margin.toFixed(1)}%`,
        JSON.stringify({ customer_code: input.customerCode, sku: input.sku, price: input.price }),
      ]
    );
    return { ok: true, data: { id: reqRows[0].req.id } };
  });
}

export async function submitPriceRule(input: { name: string; segment: string; discountPercent: number; priority: number }): Promise<ActionResult<{ id: string }>> {
  return guarded("price:manage", async (s) => {
    const name = String(input?.name ?? "").trim(), segment = String(input?.segment ?? "").trim();
    const d = Number(input?.discountPercent), pr = Number(input?.priority);
    if (name.length < 3 || name.length > 60 || !segment || segment.length > 60) return fail("Nama dan segmen aturan harus diisi (3–60 karakter).");
    if (!(d > 0 && d <= 50)) return fail("Diskon harus di antara 0 dan 50 persen.");
    if (!Number.isInteger(pr) || pr < 1 || pr > 99) return fail("Prioritas harus bilangan bulat 1–99.");
    const from = today();
    let ruleId: number;
    try {
      const { rows } = await query<{ id: number }>(
        `INSERT INTO public.price_rules (name, segment, basis, priority, valid_from, valid_to, status, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, 'Draft', $7)
         RETURNING id`,
        [name, segment, `Harga dasar - ${d}%`, pr, from, endOfMonth(from), s.userId]
      );
      ruleId = rows[0].id;
    } catch (e) {
      const pgErr = e as { code?: string; message?: string };
      return pgErr.code === "23505" ? fail("Nama aturan sudah digunakan.") : dbFail(pgErr, "Aturan belum dapat disimpan.");
    }
    try {
      const { rows: reqRows } = await query<{ req: { id: string } }>(
        "SELECT public.submit_price_change($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::jsonb) AS req",
        [s.userId, "price_rule", `Aktivasi aturan harga: ${name}`, `${segment} · price group`, `Diskon ${d}% · cek margin`, JSON.stringify({ rule_id: ruleId })]
      );
      return { ok: true, data: { id: reqRows[0].req.id } };
    } catch (e) {
      await query("DELETE FROM public.price_rules WHERE id = $1", [ruleId]);
      throw e;
    }
  });
}

const TIER_PATTERN = /(\d+)\s*[–-]\s*(\d+)\s*(?:pack|dus|kg|unit)?\s*:\s*[\d.,]+\s*%|≥\s*\d+\s*(?:pack|dus|kg|unit)?\s*:\s*[\d.,]+\s*%/i;
export async function submitVolumeRule(input: { sku: string; tiers: string; segment: string }): Promise<ActionResult<{ id: string }>> {
  return guarded("price:manage", async (s) => {
    const sku = String(input?.sku ?? ""), tiers = String(input?.tiers ?? "").trim(), segment = String(input?.segment ?? "").trim();
    if ((sku !== "*" && !isSku(sku)) || !segment || segment.length > 60 || tiers.length > 200) return fail("Data aturan volume tidak valid.");
    if (!TIER_PATTERN.test(tiers)) return fail('Format tingkat diskon tidak dikenali. Contoh: "10–24 pack: 2% · ≥25 pack: 3,5%".');
    if (sku !== "*") {
      const { rows } = await query<{ sku: string }>("SELECT sku FROM public.products WHERE sku = $1 LIMIT 1", [sku]);
      if (!rows.length) return fail("SKU tidak ditemukan.");
    }
    const { rows } = await query<{ id: number }>(
      `INSERT INTO public.volume_rules (sku, tiers, segment, status, created_by)
       VALUES ($1, $2, $3, 'Draft', $4)
       RETURNING id`,
      [sku, tiers, segment, s.userId]
    );
    const ruleId = rows[0].id;
    try {
      const { rows: reqRows } = await query<{ req: { id: string } }>(
        "SELECT public.submit_price_change($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::jsonb) AS req",
        [s.userId, "volume_rule", `Aktivasi diskon volume: ${sku}`, `1 SKU · ${segment}`, "Periksa margin efektif", JSON.stringify({ rule_id: ruleId })]
      );
      return { ok: true, data: { id: reqRows[0].req.id } };
    } catch (e) {
      await query("DELETE FROM public.volume_rules WHERE id = $1", [ruleId]);
      throw e;
    }
  });
}

export async function decidePriceRequest(input: { id: string; decision: "Disetujui" | "Ditolak"; expectedVersion: number; note?: string }): Promise<ActionResult> {
  return guarded("price:approve", async (s) => {
    if (!/^APR-\d{4,}$/.test(String(input?.id)) || (input.decision !== "Disetujui" && input.decision !== "Ditolak") || !Number.isInteger(input.expectedVersion)) return fail("Permintaan tidak valid.");
    await query(
      "SELECT public.decide_price_change($1::uuid, $2::text, $3::text, $4::text, $5::integer)",
      [s.userId, input.id, input.decision, input.note?.slice(0, 300) ?? null, input.expectedVersion]
    );
    return { ok: true, data: undefined };
  });
}

// ---------- quotation -> order -> invoice ----------
type QuoteRow = { id: string; status: Quote["status"]; valid_until: string; snapshot: Quote["snapshot"] };
type OrderRow = { id: string; status: SalesOrder["status"]; confirmed_at: string; quote_id: string; snapshot: SalesOrder["snapshot"] };
type InvoiceRow = { id: string; status: CommercialInvoice["status"]; order_id: string; issued_at: string; due_at: string; snapshot: CommercialInvoice["snapshot"] };

export async function createQuote(input: { customerCode: string; lines: { sku: string; qty: number }[] }): Promise<ActionResult<Quote>> {
  return guarded("quote:create", async (s) => {
    if (typeof input?.customerCode !== "string" || !/^B2B-\d{3,6}$/.test(input.customerCode)) return fail("Pelanggan tidak valid.");
    const wanted = (Array.isArray(input.lines) ? input.lines : []).filter((l) => l && l.qty > 0);
    if (!wanted.length || wanted.length > 100 || wanted.some((l) => !isSku(l.sku) || !Number.isInteger(l.qty) || l.qty > 100000)) return fail("Keranjang kosong atau tidak valid.");
    if (new Set(wanted.map((l) => l.sku)).size !== wanted.length) return fail("SKU duplikat dalam keranjang.");

    const skus = wanted.map((l) => l.sku);
    const [cust, prods, pub, rules, vol, contracts] = await Promise.all([
      query<{ id: number; name: string; type: string; price_group: string; status: string }>(
        "SELECT id, name, type, price_group, status FROM public.customers WHERE code = $1 LIMIT 1",
        [input.customerCode]
      ),
      query<{ sku: string; name: string; price: number; cost: number | null; wholesale_price: number | null }>(
        `SELECT p.sku, p.name, p.price, pi.cost, pi.wholesale_price
         FROM public.products p
         LEFT JOIN public.product_internal pi ON pi.product_id = p.id
         WHERE p.sku = ANY($1::text[])`,
        [skus]
      ),
      query<{ sku: string; price: number }>("SELECT sku, price FROM public.published_prices"),
      query<{ name: string; segment: string; basis: string; priority: number; valid_from: string | null; valid_to: string | null; status: string }>(
        "SELECT name, segment, basis, priority, valid_from, valid_to, status FROM public.price_rules"
      ),
      query<VolumeRule>("SELECT sku, tiers, segment, status FROM public.volume_rules"),
      query<{ sku: string; price: number; customer_id: number }>("SELECT sku, price, customer_id FROM public.contract_prices"),
    ]);
    const customer = cust.rows[0];
    if (!customer) return fail("Pelanggan tidak ditemukan.");
    if (customer.status === "Nonaktif") return fail("Pelanggan nonaktif.");

    const published = Object.fromEntries(pub.rows.map((r) => [r.sku, r.price]));
    const contractMap = Object.fromEntries(contracts.rows.filter((r) => r.customer_id === customer.id).map((r) => [`${customer.name}|${r.sku}`, r.price]));
    const pricingRules: PricingRule[] = rules.rows.map((r) => ({
      name: r.name,
      segment: r.segment,
      basis: r.basis,
      priority: r.priority,
      status: r.status,
      ...(r.valid_from ? { validFrom: r.valid_from } : {}),
      ...(r.valid_to ? { validTo: r.valid_to } : {}),
    }));
    const volumeRules = vol.rows;
    const byDate = today();

    const lines = [];
    const blocked: string[] = [];
    for (const want of wanted) {
      const row = prods.rows.find((p) => p.sku === want.sku);
      if (!row || row.cost == null) return fail(`SKU ${want.sku} tidak tersedia untuk B2B.`);
      const result = resolveB2BPrice({
        product: { sku: row.sku, name: row.name, cost: row.cost, retail: row.price, wholesale: row.wholesale_price ?? row.price },
        customer: { name: customer.name, type: customer.type, group: customer.price_group },
        qty: want.qty,
        publishedPrice: published[row.sku],
        rules: pricingRules,
        volumeRules,
        contractPrices: contractMap,
        date: byDate,
      });
      if (result.warnings.length) blocked.push(row.sku);
      lines.push({ sku: row.sku, name: row.name, qty: want.qty, unitPrice: result.unitPrice, priceSource: result.source });
    }
    if (blocked.length) return fail(`Quotation diblokir: margin di bawah 8% pada ${blocked.join(", ")}. Ajukan pengecualian melalui approval.`);

    let snapshot;
    try { snapshot = createPriceSnapshot({ customer: customer.name, customerType: customer.type, priceBookVersion: `PB-${byDate}`, pricedAt: new Date().toISOString(), lines }); }
    catch (e) { return fail(e instanceof Error ? e.message : "Snapshot tidak valid."); }

    const { rows } = await query<{ q: QuoteRow }>(
      "SELECT public.issue_quote($1::uuid, $2::text, $3::jsonb, $4::date) AS q",
      [s.userId, input.customerCode, JSON.stringify(snapshot), addDays(byDate, 7)]
    );
    const q = rows[0].q;
    return { ok: true, data: { id: q.id, status: q.status, validUntil: q.valid_until, snapshot: q.snapshot } };
  });
}

export async function acceptQuote(quoteId: string): Promise<ActionResult<SalesOrder>> {
  return guarded("order:confirm", async (s) => {
    if (!/^QT\/PAS\/\d{4}\/\d{5}$/.test(String(quoteId))) return fail("Nomor quotation tidak valid.");
    const { rows } = await query<{ o: OrderRow }>(
      "SELECT public.accept_quote($1::uuid, $2::text) AS o",
      [s.userId, quoteId]
    );
    const o = rows[0].o;
    return { ok: true, data: { id: o.id, status: o.status, confirmedAt: o.confirmed_at, quoteId: o.quote_id, snapshot: o.snapshot } };
  });
}

export async function issueInvoice(orderId: string): Promise<ActionResult<CommercialInvoice>> {
  return guarded("invoice:issue", async (s) => {
    if (!/^SO\/PAS\/\d{4}\/\d{5}$/.test(String(orderId))) return fail("Nomor order tidak valid.");
    const { rows } = await query<{ i: InvoiceRow }>(
      "SELECT public.issue_invoice($1::uuid, $2::text, $3::date) AS i",
      [s.userId, orderId, addDays(today(), 14)]
    );
    const i = rows[0].i;
    return { ok: true, data: { id: i.id, status: i.status, orderId: i.order_id, issuedAt: i.issued_at, dueAt: i.due_at, snapshot: i.snapshot } };
  });
}

// ---------- B2C order handling & stock ----------
export async function markStoreOrderPaid(ref: string): Promise<ActionResult> {
  return guarded("invoice:issue", async (s) => {
    if (!/^PSR-\d{4}-\d{4}-\d{3,}$/.test(String(ref))) return fail("Nomor pesanan tidak valid.");
    await query("SELECT public.mark_store_order_paid($1::uuid, $2::text)", [s.userId, ref]);
    return { ok: true, data: undefined };
  });
}

export async function cancelStoreOrder(input: { ref: string; reason: string }): Promise<ActionResult> {
  return guarded("order:confirm", async (s) => {
    if (!/^PSR-\d{4}-\d{4}-\d{3,}$/.test(String(input?.ref))) return fail("Nomor pesanan tidak valid.");
    await query(
      "SELECT public.cancel_store_order($1::uuid, $2::text, $3::text)",
      [s.userId, input.ref, String(input.reason ?? "").slice(0, 200)]
    );
    return { ok: true, data: undefined };
  });
}

export async function adjustStock(input: { productId: number; delta: number; note: string }): Promise<ActionResult<{ stock: number }>> {
  return guarded("inventory:manage", async (s) => {
    if (!Number.isInteger(input?.productId) || input.productId <= 0 || !Number.isInteger(input.delta) || input.delta === 0 || Math.abs(input.delta) > 100000) return fail("Perubahan stok tidak valid.");
    const { rows } = await query<{ stock: number }>(
      "SELECT public.adjust_stock($1::uuid, $2::integer, $3::integer, $4::text) AS stock",
      [s.userId, input.productId, input.delta, String(input.note ?? "").slice(0, 200)]
    );
    return { ok: true, data: { stock: Number(rows[0].stock) } };
  });
}

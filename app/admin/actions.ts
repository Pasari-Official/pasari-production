"use server";
import { AuthError, getAdminClient, requireStaff, type StaffSession } from "@/lib/insforge/server";
import { isInsforgeAdminConfigured } from "@/lib/insforge/config";
import type { Permission } from "@/lib/rbac";
import type { ActionResult } from "@/lib/admin-types";
import { resolveB2BPrice, type PricingRule, type VolumeRule } from "@/lib/pricing";
import { createPriceApprovalBatch, createPriceSnapshot, type CommercialInvoice, type Quote, type SalesOrder } from "@/lib/commerce-workflow";
import { jakartaNow } from "@/lib/orders";
import { localDate } from "@/lib/checkout-utils";

// ---------- plumbing ----------
const SAFE_CODES = new Set(["42501", "P0001", "P0002", "22023", "23514", "40001"]); // raised by our SQL with user-facing messages
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const today = () => localDate(jakartaNow());
const addDays = (iso: string, d: number) => { const t = new Date(`${iso}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
const endOfMonth = (iso: string) => { const [y, m] = iso.split("-").map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

function dbFail(error: { code?: string; message: string }, fallback: string) {
  if (error.code && SAFE_CODES.has(error.code)) return fail(error.message);
  if (error.code === "23505") return fail("Data yang sama sudah ada atau dokumen sudah pernah dibuat.");
  console.error("[admin action] database error", { code: error.code, message: error.message });
  return fail(fallback);
}

async function guarded<T>(permission: Permission, run: (s: StaffSession) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (!isInsforgeAdminConfigured()) return fail("Mode demo: backend InsForge belum dikonfigurasi, perubahan tidak disimpan.");
  try { return await run(await requireStaff(permission)); }
  catch (e) {
    if (e instanceof AuthError) return fail(e.message);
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
    const admin = getAdminClient().database;
    const { data, error } = await admin.from("products").select("sku, product_internal(cost)").in("sku", entries.map(([k]) => k));
    if (error) return dbFail(error, "Gagal memeriksa harga modal.");
    const costs: Record<string, number> = {};
    for (const r of data as unknown as { sku: string; product_internal: { cost: number | null } | { cost: number | null }[] | null }[]) {
      const i = Array.isArray(r.product_internal) ? r.product_internal[0] : r.product_internal;
      if (i?.cost != null) costs[r.sku] = i.cost;
    }
    if ((data ?? []).length !== entries.length) return fail("Ada SKU yang tidak ditemukan.");
    try { createPriceApprovalBatch("pending", values, costs, new Date().toISOString()); } catch (e) { return fail(e instanceof Error ? e.message : "Harga tidak valid."); }
    const lowest = Math.min(...entries.map(([sku, price]) => (costs[sku] ? ((price - costs[sku]) / price) * 100 : 100)));
    const { data: req, error: rpcError } = await admin.rpc("submit_price_change", {
      p_actor: s.userId, p_kind: "daily_price", p_title: `Update harga harian · ${entries.length} SKU`, p_scope: `${entries.length} SKU · Harga grosir`,
      p_risk: lowest < 8 ? `Margin terendah ${lowest.toFixed(1)}% (di bawah 8%)` : `Margin terendah ${lowest.toFixed(1)}%`, p_payload: { values },
    });
    if (rpcError) return dbFail(rpcError, "Pengajuan harga belum dapat disimpan.");
    return { ok: true, data: { id: (req as { id: string }).id } };
  });
}

export async function submitContractPrice(input: { customerCode: string; sku: string; price: number }): Promise<ActionResult<{ id: string }>> {
  return guarded("price:manage", async (s) => {
    if (typeof input?.customerCode !== "string" || !/^B2B-\d{3,6}$/.test(input.customerCode) || !isSku(input.sku) || !isMoney(input.price)) return fail("Data harga kontrak tidak valid.");
    const admin = getAdminClient().database;
    const { data: prod, error } = await admin.from("products").select("sku, product_internal(cost)").eq("sku", input.sku).limit(1);
    if (error) return dbFail(error, "Gagal memeriksa produk.");
    if (!prod?.length) return fail("SKU tidak ditemukan.");
    const i = (prod[0] as unknown as { product_internal: { cost: number | null } | { cost: number | null }[] | null }).product_internal;
    const cost = (Array.isArray(i) ? i[0] : i)?.cost;
    if (cost != null && input.price < cost) return fail("Harga kontrak berada di bawah harga modal.");
    const margin = cost ? ((input.price - cost) / input.price) * 100 : 100;
    const { data: req, error: rpcError } = await admin.rpc("submit_price_change", {
      p_actor: s.userId, p_kind: "contract_price", p_title: `Aktivasi harga kontrak: ${input.customerCode}|${input.sku}`, p_scope: `${input.customerCode} · ${input.sku}`,
      p_risk: margin < 8 ? `Margin ${margin.toFixed(1)}% (di bawah 8%)` : `Margin ${margin.toFixed(1)}%`, p_payload: { customer_code: input.customerCode, sku: input.sku, price: input.price },
    });
    if (rpcError) return dbFail(rpcError, "Pengajuan harga kontrak belum dapat disimpan.");
    return { ok: true, data: { id: (req as { id: string }).id } };
  });
}

export async function submitPriceRule(input: { name: string; segment: string; discountPercent: number; priority: number }): Promise<ActionResult<{ id: string }>> {
  return guarded("price:manage", async (s) => {
    const name = String(input?.name ?? "").trim(), segment = String(input?.segment ?? "").trim();
    const d = Number(input?.discountPercent), pr = Number(input?.priority);
    if (name.length < 3 || name.length > 60 || !segment || segment.length > 60) return fail("Nama dan segmen aturan harus diisi (3–60 karakter).");
    if (!(d > 0 && d <= 50)) return fail("Diskon harus di antara 0 dan 50 persen.");
    if (!Number.isInteger(pr) || pr < 1 || pr > 99) return fail("Prioritas harus bilangan bulat 1–99.");
    const admin = getAdminClient().database;
    const from = today();
    const { data: rule, error } = await admin.from("price_rules").insert({ name, segment, basis: `Harga dasar - ${d}%`, priority: pr, valid_from: from, valid_to: endOfMonth(from), status: "Draft", created_by: s.userId }).select("id");
    if (error) return error.code === "23505" ? fail("Nama aturan sudah digunakan.") : dbFail(error, "Aturan belum dapat disimpan.");
    const ruleId = (rule as { id: number }[])[0].id;
    const { data: req, error: rpcError } = await admin.rpc("submit_price_change", {
      p_actor: s.userId, p_kind: "price_rule", p_title: `Aktivasi aturan harga: ${name}`, p_scope: `${segment} · price group`, p_risk: `Diskon ${d}% · cek margin`, p_payload: { rule_id: ruleId },
    });
    if (rpcError) { await admin.from("price_rules").delete().eq("id", ruleId); return dbFail(rpcError, "Pengajuan aturan belum dapat disimpan."); }
    return { ok: true, data: { id: (req as { id: string }).id } };
  });
}

const TIER_PATTERN = /(\d+)\s*[–-]\s*(\d+)\s*(?:pack|dus|kg|unit)?\s*:\s*[\d.,]+\s*%|≥\s*\d+\s*(?:pack|dus|kg|unit)?\s*:\s*[\d.,]+\s*%/i;
export async function submitVolumeRule(input: { sku: string; tiers: string; segment: string }): Promise<ActionResult<{ id: string }>> {
  return guarded("price:manage", async (s) => {
    const sku = String(input?.sku ?? ""), tiers = String(input?.tiers ?? "").trim(), segment = String(input?.segment ?? "").trim();
    if ((sku !== "*" && !isSku(sku)) || !segment || segment.length > 60 || tiers.length > 200) return fail("Data aturan volume tidak valid.");
    if (!TIER_PATTERN.test(tiers)) return fail('Format tingkat diskon tidak dikenali. Contoh: "10–24 pack: 2% · ≥25 pack: 3,5%".');
    const admin = getAdminClient().database;
    if (sku !== "*") { const { data } = await admin.from("products").select("sku").eq("sku", sku).limit(1); if (!data?.length) return fail("SKU tidak ditemukan."); }
    const { data: rule, error } = await admin.from("volume_rules").insert({ sku, tiers, segment, status: "Draft", created_by: s.userId }).select("id");
    if (error) return dbFail(error, "Aturan belum dapat disimpan.");
    const ruleId = (rule as { id: number }[])[0].id;
    const { data: req, error: rpcError } = await admin.rpc("submit_price_change", {
      p_actor: s.userId, p_kind: "volume_rule", p_title: `Aktivasi diskon volume: ${sku}`, p_scope: `1 SKU · ${segment}`, p_risk: "Periksa margin efektif", p_payload: { rule_id: ruleId },
    });
    if (rpcError) { await admin.from("volume_rules").delete().eq("id", ruleId); return dbFail(rpcError, "Pengajuan aturan belum dapat disimpan."); }
    return { ok: true, data: { id: (req as { id: string }).id } };
  });
}

export async function decidePriceRequest(input: { id: string; decision: "Disetujui" | "Ditolak"; expectedVersion: number; note?: string }): Promise<ActionResult> {
  return guarded("price:approve", async (s) => {
    if (!/^APR-\d{4,}$/.test(String(input?.id)) || (input.decision !== "Disetujui" && input.decision !== "Ditolak") || !Number.isInteger(input.expectedVersion)) return fail("Permintaan tidak valid.");
    const { error } = await getAdminClient().database.rpc("decide_price_change", {
      p_actor: s.userId, p_id: input.id, p_decision: input.decision, p_note: input.note?.slice(0, 300) ?? null, p_expected_version: input.expectedVersion,
    });
    if (error) return dbFail(error, "Keputusan belum dapat disimpan.");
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

    const admin = getAdminClient().database;
    const [cust, prods, pub, rules, vol, contracts] = await Promise.all([
      admin.from("customers").select("id, name, type, price_group, status").eq("code", input.customerCode).limit(1),
      admin.from("products").select("sku, name, price, product_internal(cost, wholesale_price)").in("sku", wanted.map((l) => l.sku)),
      admin.from("published_prices").select("sku, price"),
      admin.from("price_rules").select("name, segment, basis, priority, valid_from, valid_to, status"),
      admin.from("volume_rules").select("sku, tiers, segment, status"),
      admin.from("contract_prices").select("sku, price, customer_id"),
    ]);
    for (const r of [cust, prods, pub, rules, vol, contracts]) if (r.error) return dbFail(r.error, "Gagal memuat data harga.");
    const customer = (cust.data as unknown as { id: number; name: string; type: string; price_group: string; status: string }[])[0];
    if (!customer) return fail("Pelanggan tidak ditemukan.");
    if (customer.status === "Nonaktif") return fail("Pelanggan nonaktif.");

    const published = Object.fromEntries((pub.data as { sku: string; price: number }[]).map((r) => [r.sku, r.price]));
    const contractMap = Object.fromEntries((contracts.data as { sku: string; price: number; customer_id: number }[]).filter((r) => r.customer_id === customer.id).map((r) => [`${customer.name}|${r.sku}`, r.price]));
    const pricingRules: PricingRule[] = (rules.data as { name: string; segment: string; basis: string; priority: number; valid_from: string | null; valid_to: string | null; status: string }[])
      .map((r) => ({ name: r.name, segment: r.segment, basis: r.basis, priority: r.priority, status: r.status, ...(r.valid_from ? { validFrom: r.valid_from } : {}), ...(r.valid_to ? { validTo: r.valid_to } : {}) }));
    const volumeRules = vol.data as VolumeRule[];
    const byDate = today();

    const lines = [];
    const blocked: string[] = [];
    for (const want of wanted) {
      const row = (prods.data as unknown as { sku: string; name: string; price: number; product_internal: { cost: number | null; wholesale_price: number | null } | { cost: number | null; wholesale_price: number | null }[] | null }[]).find((p) => p.sku === want.sku);
      const internal = row && (Array.isArray(row.product_internal) ? row.product_internal[0] : row.product_internal);
      if (!row || internal?.cost == null) return fail(`SKU ${want.sku} tidak tersedia untuk B2B.`);
      const result = resolveB2BPrice({ product: { sku: row.sku, name: row.name, cost: internal.cost, retail: row.price, wholesale: internal.wholesale_price ?? row.price }, customer: { name: customer.name, type: customer.type, group: customer.price_group },
        qty: want.qty, publishedPrice: published[row.sku], rules: pricingRules, volumeRules, contractPrices: contractMap, date: byDate });
      if (result.warnings.length) blocked.push(row.sku);
      lines.push({ sku: row.sku, name: row.name, qty: want.qty, unitPrice: result.unitPrice, priceSource: result.source });
    }
    if (blocked.length) return fail(`Quotation diblokir: margin di bawah 8% pada ${blocked.join(", ")}. Ajukan pengecualian melalui approval.`);

    let snapshot;
    try { snapshot = createPriceSnapshot({ customer: customer.name, customerType: customer.type, priceBookVersion: `PB-${byDate}`, pricedAt: new Date().toISOString(), lines }); }
    catch (e) { return fail(e instanceof Error ? e.message : "Snapshot tidak valid."); }

    const { data, error } = await admin.rpc("issue_quote", { p_actor: s.userId, p_customer_code: input.customerCode, p_snapshot: snapshot, p_valid_until: addDays(byDate, 7) });
    if (error) return dbFail(error, "Quotation belum dapat diterbitkan.");
    const q = data as QuoteRow;
    return { ok: true, data: { id: q.id, status: q.status, validUntil: q.valid_until, snapshot: q.snapshot } };
  });
}

export async function acceptQuote(quoteId: string): Promise<ActionResult<SalesOrder>> {
  return guarded("order:confirm", async (s) => {
    if (!/^QT\/PAS\/\d{4}\/\d{5}$/.test(String(quoteId))) return fail("Nomor quotation tidak valid.");
    const { data, error } = await getAdminClient().database.rpc("accept_quote", { p_actor: s.userId, p_quote_id: quoteId });
    if (error) return dbFail(error, "Order belum dapat dikonfirmasi.");
    const o = data as OrderRow;
    return { ok: true, data: { id: o.id, status: o.status, confirmedAt: o.confirmed_at, quoteId: o.quote_id, snapshot: o.snapshot } };
  });
}

export async function issueInvoice(orderId: string): Promise<ActionResult<CommercialInvoice>> {
  return guarded("invoice:issue", async (s) => {
    if (!/^SO\/PAS\/\d{4}\/\d{5}$/.test(String(orderId))) return fail("Nomor order tidak valid.");
    const { data, error } = await getAdminClient().database.rpc("issue_invoice", { p_actor: s.userId, p_order_id: orderId, p_due_at: addDays(today(), 14) });
    if (error) return dbFail(error, "Invoice belum dapat diterbitkan.");
    const i = data as InvoiceRow;
    return { ok: true, data: { id: i.id, status: i.status, orderId: i.order_id, issuedAt: i.issued_at, dueAt: i.due_at, snapshot: i.snapshot } };
  });
}

// ---------- B2C order handling & stock ----------
export async function markStoreOrderPaid(ref: string): Promise<ActionResult> {
  return guarded("invoice:issue", async (s) => {
    if (!/^PSR-\d{4}-\d{4}-\d{3,}$/.test(String(ref))) return fail("Nomor pesanan tidak valid.");
    const { error } = await getAdminClient().database.rpc("mark_store_order_paid", { p_actor: s.userId, p_ref: ref });
    if (error) return dbFail(error, "Pembayaran belum dapat dikonfirmasi.");
    return { ok: true, data: undefined };
  });
}

export async function cancelStoreOrder(input: { ref: string; reason: string }): Promise<ActionResult> {
  return guarded("order:confirm", async (s) => {
    if (!/^PSR-\d{4}-\d{4}-\d{3,}$/.test(String(input?.ref))) return fail("Nomor pesanan tidak valid.");
    const { error } = await getAdminClient().database.rpc("cancel_store_order", { p_actor: s.userId, p_ref: input.ref, p_reason: String(input.reason ?? "").slice(0, 200) });
    if (error) return dbFail(error, "Pesanan belum dapat dibatalkan.");
    return { ok: true, data: undefined };
  });
}

export async function adjustStock(input: { productId: number; delta: number; note: string }): Promise<ActionResult<{ stock: number }>> {
  return guarded("inventory:manage", async (s) => {
    if (!Number.isInteger(input?.productId) || input.productId <= 0 || !Number.isInteger(input.delta) || input.delta === 0 || Math.abs(input.delta) > 100000) return fail("Perubahan stok tidak valid.");
    const { data, error } = await getAdminClient().database.rpc("adjust_stock", { p_actor: s.userId, p_product_id: input.productId, p_delta: input.delta, p_note: String(input.note ?? "").slice(0, 200) });
    if (error) return dbFail(error, "Stok belum dapat disesuaikan.");
    return { ok: true, data: { stock: Number(data) } };
  });
}

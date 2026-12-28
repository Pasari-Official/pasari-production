import type { AdminApproval, AdminAuditLog, AdminCustomer, AdminOrder, AdminPriceRule, AdminProduct, AdminVolumeRule } from "./admin-types.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function formatWib(iso: string, sep = ", "): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(iso)).reduce<Record<string, string>>((a, p) => { a[p.type] = p.value; return a; }, {});
  return `${parts.day} ${MONTHS[Number(parts.month) - 1]} ${parts.year}${sep}${parts.hour}:${parts.minute}`;
}
const one = <T,>(v: T | T[] | null | undefined): T | undefined => (Array.isArray(v) ? v[0] : v ?? undefined);

export type ProductRow = { sku: string; name: string; unit: string; price: number; categories: { name: string } | { name: string }[] | null;
  product_internal: { cost: number | null; wholesale_price: number | null; stock: number; min_stock: number } | { cost: number | null; wholesale_price: number | null; stock: number; min_stock: number }[] | null };

/** Only products with B2B cost data are part of the B2B product master. */
export function mapAdminProduct(row: ProductRow): AdminProduct | null {
  const i = one(row.product_internal);
  if (!i || i.cost == null) return null;
  const status = i.stock <= i.min_stock / 2 ? "Stok kritis" : i.stock <= i.min_stock ? "Stok rendah" : "Aktif";
  return { sku: row.sku, name: row.name, cat: one(row.categories)?.name ?? "-", unit: row.unit, cost: i.cost, retail: row.price, wholesale: i.wholesale_price ?? row.price, stock: i.stock, status };
}

export type CustomerRow = { name: string; code: string; type: string; price_group: string; orders_count: number; receivable: number | string; status: string };
export const mapCustomer = (r: CustomerRow): AdminCustomer => ({ name: r.name, code: r.code, type: r.type, group: r.price_group, orders: r.orders_count, receivable: Number(r.receivable), status: r.status });

const periodOf = (from: string | null, to: string | null, basis: string) => {
  if (!from && !to) return basis.toLowerCase().includes("kontrak") ? "Sesuai kontrak" : "Tanpa batas";
  const f = (d: string | Date) => { const s = d instanceof Date ? d.toISOString() : String(d ?? ""); return `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}`; };
  return `${from ? f(from) : "…"} – ${to ? f(to) : "…"}`;
};
export type PriceRuleRow = { name: string; segment: string; basis: string; priority: number; valid_from: string | null; valid_to: string | null; status: string };
export const mapPriceRule = (r: PriceRuleRow): AdminPriceRule => ({ name: r.name, segment: r.segment, basis: r.basis, priority: r.priority, period: periodOf(r.valid_from, r.valid_to, r.basis), status: r.status,
  ...(r.valid_from ? { validFrom: r.valid_from } : {}), ...(r.valid_to ? { validTo: r.valid_to } : {}) });

export type VolumeRuleRow = { sku: string; tiers: string; segment: string; status: string };
export const mapVolumeRule = (r: VolumeRuleRow, names: Record<string, string>): AdminVolumeRule => ({ sku: r.sku, product: r.sku === "*" ? "Semua produk" : names[r.sku] ?? r.sku, tiers: r.tiers, segment: r.segment, status: r.status });

export type ApprovalRow = { id: string; kind: string; title: string; scope: string; risk: string; status: string; submitted_by: string; submitted_by_name: string; submitted_at: string; decided_at?: string | null; version: number; decision_note: string | null; payload?: Record<string, unknown> | null };
function summarizePricePayload(kind: string, payload?: Record<string, unknown> | null): string | undefined {
  if (!payload) return undefined;
  const rp = (n: unknown) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;
  if (kind === "daily_price" && payload.values && typeof payload.values === "object") {
    const entries = Object.entries(payload.values as Record<string, unknown>);
    return entries.map(([sku, price]) => `${sku}: ${rp(price)}`).join(" · ");
  }
  if (kind === "contract_price" && payload.sku) {
    return `${String(payload.customer_code ?? "")} · ${String(payload.sku)}: ${rp(payload.price)}`;
  }
  if (kind === "volume_rule" && payload.sku) {
    return `${String(payload.sku)} · ${String(payload.tiers ?? "")}`;
  }
  if (kind === "price_rule" && payload.name) {
    return `${String(payload.name)} (${String(payload.segment ?? "")})`;
  }
  return undefined;
}
export const mapApproval = (r: ApprovalRow): AdminApproval => {
  const details = summarizePricePayload(r.kind, r.payload);
  return {
    id: r.id, title: r.title, scope: r.scope, owner: r.submitted_by_name || "Staf", ownerId: r.submitted_by,
    date: formatWib(r.submitted_at, " · "), risk: r.risk, status: r.status, kind: r.kind, version: r.version,
    ...(r.decided_at ? { decidedAt: formatWib(r.decided_at, " · ") } : {}),
    ...(r.decision_note ? { note: r.decision_note } : {}),
    ...(details ? { details } : {}),
  };
};

export type AuditLogRow = { id: number; at: string; actor_role: string; action: string; entity: string; entity_id: string | null; detail: Record<string, unknown> | null };
export const mapAuditLog = (r: AuditLogRow): AdminAuditLog => ({
  id: r.id,
  at: formatWib(r.at, " · "),
  actorRole: r.actor_role || "system",
  action: r.action,
  entity: r.entity,
  entityId: r.entity_id ?? "-",
  detail: r.detail ? Object.entries(r.detail).map(([k, v]) => `${k}: ${String(v ?? "")}`).join(" · ") : "-",
});

const PAY: Record<string, string> = { transfer: "Transfer bank", qris: "QRIS", ewallet: "E-wallet", cod: "COD" };
export type StoreOrderRow = { ref: string; customer_name: string; created_at: string; total: number; status: string; payment_method: string };
export type SalesOrderRow = { id: string; confirmed_at: string; subtotal: number | string; status: string; customers: { name: string; type: string } | { name: string; type: string }[] | null };
const B2B_STATUS: Record<string, string> = { Confirmed: "Perlu diproses", Processing: "Diproses", Cancelled: "Dibatalkan" };

export function mergeOrders(store: StoreOrderRow[], sales: SalesOrderRow[], limit = 50): AdminOrder[] {
  const rows = [
    ...store.map((o) => ({ at: o.created_at, row: { id: o.ref, customer: o.customer_name, channel: "B2C · Online", date: formatWib(o.created_at), total: o.total, status: o.status, pay: PAY[o.payment_method] ?? o.payment_method } })),
    ...sales.map((o) => { const c = one(o.customers); return { at: o.confirmed_at, row: { id: o.id, customer: c?.name ?? "-", channel: `B2B · ${c?.type ?? ""}`.trim(), date: formatWib(o.confirmed_at), total: Number(o.subtotal), status: B2B_STATUS[o.status] ?? o.status, pay: "Termin" } }; }),
  ];
  return rows.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit).map((r) => r.row);
}

import type { AdminData } from "./admin-types";
import { getUserClient } from "@/lib/insforge/server";
import { mapAdminProduct, mapApproval, mapAuditLog, mapCustomer, mapPriceRule, mapVolumeRule, mergeOrders,
  type ApprovalRow, type AuditLogRow, type CustomerRow, type PriceRuleRow, type ProductRow, type SalesOrderRow, type StoreOrderRow, type VolumeRuleRow } from "./admin-mappers.ts";

/**
 * Loads everything the admin UI needs with the signed-in staff member's own token.
 * Row-level security therefore decides what each role can see; an empty list can mean "not permitted".
 */
export async function loadAdminData(): Promise<AdminData> {
  const db = (await getUserClient()).database;
  const [products, customers, published, rules, volume, contracts, approvals, storeOrders, salesOrders, auditLogs] = await Promise.all([
    db.from("products").select("sku, name, unit, price, categories(name), product_internal(cost, wholesale_price, stock, min_stock)").order("sku"),
    db.from("customers").select("name, code, type, price_group, orders_count, receivable, status").order("code", { ascending: false }),
    db.from("published_prices").select("sku, price"),
    db.from("price_rules").select("name, segment, basis, priority, valid_from, valid_to, status").order("priority"),
    db.from("volume_rules").select("sku, tiers, segment, status").order("id"),
    db.from("contract_prices").select("sku, price, customers(name)"),
    db.from("price_change_requests").select("id, kind, title, scope, risk, status, submitted_by, submitted_by_name, submitted_at, decided_at, version, decision_note, payload").order("submitted_at", { ascending: false }).limit(60),
    db.from("store_orders").select("ref, customer_name, created_at, total, status, payment_method").order("created_at", { ascending: false }).limit(50),
    db.from("sales_orders").select("id, confirmed_at, subtotal, status, customers(name, type)").order("confirmed_at", { ascending: false }).limit(50),
    db.from("audit_logs").select("id, at, actor_role, action, entity, entity_id, detail").order("at", { ascending: false }).limit(60),
  ]);
  for (const r of [products, customers, published, rules, volume, contracts, approvals, storeOrders, salesOrders]) if (r.error) throw new Error(`Gagal memuat data admin: ${r.error.message}`);

  const adminProducts = (products.data as unknown as ProductRow[]).flatMap((r) => mapAdminProduct(r) ?? []);
  const names = Object.fromEntries(adminProducts.map((p) => [p.sku, p.name]));
  return {
    products: adminProducts,
    customers: (customers.data as unknown as CustomerRow[]).map(mapCustomer),
    orders: mergeOrders(storeOrders.data as unknown as StoreOrderRow[], salesOrders.data as unknown as SalesOrderRow[]),
    publishedPrices: Object.fromEntries((published.data as { sku: string; price: number }[]).map((r) => [r.sku, r.price])),
    contractPrices: Object.fromEntries((contracts.data as unknown as { sku: string; price: number; customers: { name: string } | { name: string }[] | null }[])
      .flatMap((r) => { const c = Array.isArray(r.customers) ? r.customers[0] : r.customers; return c ? [[`${c.name}|${r.sku}`, r.price]] : []; })),
    priceRules: (rules.data as unknown as PriceRuleRow[]).map(mapPriceRule),
    volumeRules: (volume.data as unknown as VolumeRuleRow[]).map((r) => mapVolumeRule(r, names)),
    approvals: (approvals.data as unknown as ApprovalRow[]).map(mapApproval),
    auditLogs: auditLogs.error ? [] : (auditLogs.data as unknown as AuditLogRow[]).map(mapAuditLog),
  };
}

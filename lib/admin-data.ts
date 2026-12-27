import type { AdminData } from "./admin-types";
import { query } from "@/lib/db/pool";
import {
  mapAdminProduct,
  mapApproval,
  mapCustomer,
  mapPriceRule,
  mapVolumeRule,
  mergeOrders,
  type ApprovalRow,
  type CustomerRow,
  type PriceRuleRow,
  type ProductRow,
  type SalesOrderRow,
  type StoreOrderRow,
  type VolumeRuleRow,
} from "./admin-mappers.ts";

/** Loads everything the admin UI needs directly from Postgres. */
export async function loadAdminData(): Promise<AdminData> {
  const [products, customers, published, rules, volume, contracts, approvals, storeOrders, salesOrders] = await Promise.all([
    query<ProductRow>(
      `SELECT p.sku, p.name, p.unit, p.price,
              json_build_object('name', c.name) AS categories,
              json_build_object('cost', pi.cost, 'wholesale_price', pi.wholesale_price, 'stock', pi.stock, 'min_stock', pi.min_stock) AS product_internal
       FROM public.products p
       LEFT JOIN public.categories c ON c.id = p.category_id
       LEFT JOIN public.product_internal pi ON pi.product_id = p.id
       ORDER BY p.sku`
    ),
    query<CustomerRow>(
      "SELECT name, code, type, price_group, orders_count, receivable, status FROM public.customers ORDER BY code DESC"
    ),
    query<{ sku: string; price: number }>("SELECT sku, price FROM public.published_prices"),
    query<PriceRuleRow>(
      "SELECT name, segment, basis, priority, valid_from, valid_to, status FROM public.price_rules ORDER BY priority"
    ),
    query<VolumeRuleRow>("SELECT sku, tiers, segment, status FROM public.volume_rules ORDER BY id"),
    query<{ sku: string; price: number; customer_name: string | null }>(
      `SELECT cp.sku, cp.price, c.name AS customer_name
       FROM public.contract_prices cp
       LEFT JOIN public.customers c ON c.id = cp.customer_id`
    ),
    query<ApprovalRow>(
      `SELECT id, kind, title, scope, risk, status, submitted_by, submitted_by_name, submitted_at, version, decision_note
       FROM public.price_change_requests
       ORDER BY submitted_at DESC
       LIMIT 60`
    ),
    query<StoreOrderRow>(
      "SELECT ref, customer_name, created_at, total, status, payment_method FROM public.store_orders ORDER BY created_at DESC LIMIT 50"
    ),
    query<SalesOrderRow>(
      `SELECT so.id, so.confirmed_at, so.subtotal, so.status,
              json_build_object('name', c.name, 'type', c.type) AS customers
       FROM public.sales_orders so
       LEFT JOIN public.customers c ON c.id = so.customer_id
       ORDER BY so.confirmed_at DESC
       LIMIT 50`
    ),
  ]);

  const adminProducts = products.rows.flatMap((r) => mapAdminProduct(r) ?? []);
  const names = Object.fromEntries(adminProducts.map((p) => [p.sku, p.name]));
  return {
    products: adminProducts,
    customers: customers.rows.map(mapCustomer),
    orders: mergeOrders(storeOrders.rows, salesOrders.rows),
    publishedPrices: Object.fromEntries(published.rows.map((r) => [r.sku, r.price])),
    contractPrices: Object.fromEntries(
      contracts.rows.flatMap((r) => (r.customer_name ? [[`${r.customer_name}|${r.sku}`, r.price]] : []))
    ),
    priceRules: rules.rows.map(mapPriceRule),
    volumeRules: volume.rows.map((r) => mapVolumeRule(r, names)),
    approvals: approvals.rows.map(mapApproval),
  };
}

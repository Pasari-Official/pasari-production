import test from "node:test";
import assert from "node:assert/strict";
import { mapAdminProduct, mapApproval, mergeOrders, mapPriceRule, formatWib } from "../lib/admin-mappers.ts";
import { mapProduct } from "../lib/catalog-mappers.ts";

test("formatWib renders Asia/Jakarta time in Indonesian month names", () => {
  assert.equal(formatWib("2026-12-08T02:05:00Z"), "08 Des 2026, 09:05");
  assert.equal(formatWib("2026-12-08T02:05:00Z", " · "), "08 Des 2026 · 09:05");
});
test("admin product status thresholds and B2B-only filter", () => {
  const row = (stock, cost = 100) => ({ sku: "S", name: "N", unit: "u", price: 200, categories: [{ name: "Cat" }], product_internal: { cost, wholesale_price: 150, stock, min_stock: 50 } });
  assert.equal(mapAdminProduct(row(96)).status, "Aktif");
  assert.equal(mapAdminProduct(row(42)).status, "Stok rendah");
  assert.equal(mapAdminProduct(row(18)).status, "Stok kritis");
  assert.equal(mapAdminProduct(row(10, null)), null);
  assert.equal(mapAdminProduct({ ...row(1), product_internal: null }), null);
});
test("price rule period + approval mapping", () => {
  assert.equal(mapPriceRule({ name: "A", segment: "s", basis: "Harga kontrak", priority: 1, valid_from: null, valid_to: null, status: "Aktif" }).period, "Sesuai kontrak");
  assert.equal(mapPriceRule({ name: "A", segment: "s", basis: "x", priority: 1, valid_from: "2026-12-01", valid_to: "2026-12-31", status: "Aktif" }).period, "01 Des 2026 – 31 Des 2026");
  const a = mapApproval({ id: "APR-0001", kind: "daily_price", title: "t", scope: "s", risk: "r", status: "Menunggu", submitted_by: "u1", submitted_by_name: "Rina", submitted_at: "2026-12-08T02:05:00Z", version: 3, decision_note: null });
  assert.deepEqual([a.owner, a.ownerId, a.version, a.date], ["Rina", "u1", 3, "08 Des 2026 · 09:05"]);
});
test("orders from both channels are merged newest-first", () => {
  const out = mergeOrders(
    [{ ref: "PSR-1", customer_name: "A", created_at: "2026-12-08T01:00:00Z", total: 100, status: "Perlu diproses", payment_method: "cod" }],
    [{ id: "SO-1", confirmed_at: "2026-12-08T03:00:00Z", subtotal: "730000", status: "Confirmed", customers: { name: "PT B", type: "HORECA" } }]);
  assert.deepEqual(out.map((o) => o.id), ["SO-1", "PSR-1"]);
  assert.equal(out[0].channel, "B2B · HORECA"); assert.equal(out[0].total, 730000); assert.equal(out[1].pay, "COD");
});
test("catalog row mapping handles embedded category shapes and optional fields", () => {
  const base = { id: 3, slug: "x", name: "X", unit: "kg", price: 1000, old_price: null, badge: null, emoji: "e", tone: "t", image_url: "i", description: "d", rating: "4.8", sold_label: "1rb+" };
  const p = mapProduct({ ...base, categories: { name: "C", slug: "c" } });
  assert.equal(p.category, "C"); assert.equal(p.rating, 4.8); assert.ok(!("oldPrice" in p) && !("badge" in p));
  assert.equal(mapProduct({ ...base, old_price: 1500, badge: "Promo", categories: [{ name: "D", slug: "d" }] }).oldPrice, 1500);
  assert.throws(() => mapProduct({ ...base, categories: null }));
});

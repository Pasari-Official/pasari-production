import test from "node:test";
import assert from "node:assert/strict";
import { maxQty, isSoldOut, stockNote, stockStatus } from "../lib/stock.ts";
import { parseStockError } from "../lib/orders.ts";
import { applyStock } from "../lib/catalog-mappers.ts";

test("cart limits follow live stock; untracked stock means unlimited up to 99", () => {
  assert.equal(maxQty({}), 99); assert.equal(maxQty({ stock: 150 }), 99); assert.equal(maxQty({ stock: 7 }), 7); assert.equal(maxQty({ stock: 0 }), 0); assert.equal(maxQty({ stock: -3 }), 0);
  assert.equal(isSoldOut({}), false); assert.equal(isSoldOut({ stock: 0 }), true); assert.equal(isSoldOut({ stock: 1 }), false);
});
test("stock labels", () => {
  assert.equal(stockNote({}), ""); assert.equal(stockNote({ stock: 0 }), "Stok habis"); assert.equal(stockNote({ stock: 3 }), "Sisa 3"); assert.equal(stockNote({ stock: 6 }), "");
  assert.deepEqual([{}, { stock: 0 }, { stock: 5 }, { stock: 40 }].map(stockStatus), ["Tersedia", "Stok habis", "Tersisa 5", "Tersedia"]);
});
test("stock shortage message is split into text + machine fields", () => {
  const r = parseStockError("Stok Bayam Hijau tidak mencukupi (tersisa 3) [pid=12;avail=3]");
  assert.deepEqual(r, { message: "Stok Bayam Hijau tidak mencukupi (tersisa 3)", productId: 12, available: 3 });
  assert.equal(parseStockError("Produk 5 tidak tersedia"), null);
});
test("availability feed is merged; products missing from the feed are treated as sold out", () => {
  const out = applyStock([{ id: 1 }, { id: 2 }, { id: 3 }], [{ product_id: 1, available: 12 }, { product_id: 2, available: "0" }]);
  assert.deepEqual(out.map((p) => p.stock), [12, 0, 0]);
});

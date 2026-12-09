import test from "node:test";
import assert from "node:assert/strict";
import { parseOrderInput, normalizePhone, jakartaNow, rateLimited } from "../lib/orders.ts";

const base = () => ({
  customer: { name: "Nadia Putri", phone: "0812-3456-7890", email: "", province: "DKI Jakarta", city: "Jakarta Pusat", district: "Tanah Abang", village: "Karet Tengsin", postalCode: "10220", address: "Jl. Contoh No. 1 RT 07", note: "" },
  delivery: { type: "scheduled", date: "2026-12-10", slot: "08.00–10.00" }, payment: "qris", items: [{ id: 1, qty: 2 }],
});
const noon = new Date(2026, 11, 8, 12, 0);

test("accepts a valid order and normalizes the phone", () => {
  const r = parseOrderInput(base(), noon);
  assert.equal(r.ok, true); assert.equal(r.value.customer.phone, "+6281234567890");
});
test("normalizePhone variants", () => {
  assert.equal(normalizePhone("081234567890"), "+6281234567890");
  assert.equal(normalizePhone("6281234567890"), "+6281234567890");
  assert.equal(normalizePhone("+62 812-3456-7890"), "+6281234567890");
});
test("rejects bad input with specific errors", () => {
  const bad = (mut) => { const b = base(); mut(b); const r = parseOrderInput(b, noon); assert.equal(r.ok, false); return r.errors.join(" | "); };
  assert.match(bad((b) => (b.customer.phone = "123")), /WhatsApp/);
  assert.match(bad((b) => (b.customer.postalCode = "12")), /Kode pos/);
  assert.match(bad((b) => (b.customer.name = "A")), /Nama/);
  assert.match(bad((b) => (b.payment = "bitcoin")), /pembayaran/);
  assert.match(bad((b) => (b.delivery.slot = "01.00–02.00")), /Slot/);
  assert.match(bad((b) => (b.delivery.date = "2026-12-08")), /Slot/);        // scheduled must be from tomorrow
  assert.match(bad((b) => (b.items = [])), /Keranjang/);
  assert.match(bad((b) => (b.items = [{ id: 1, qty: 0 }])), /Item/);
  assert.match(bad((b) => (b.items = [{ id: 1, qty: 100 }])), /Item/);
  assert.match(bad((b) => (b.items = [{ id: 1.5, qty: 1 }])), /Item/);
  assert.match(bad((b) => (b.items = [{ id: 1, qty: 1 }, { id: 1, qty: 2 }])), /duplikat/);
  assert.equal(parseOrderInput(null, noon).ok, false);
  assert.equal(parseOrderInput("x", noon).ok, false);
});
test("same-day uses only slots still ahead", () => {
  const b = base(); b.delivery = { type: "same-day", date: "2026-12-08", slot: "09.00–11.00" };
  assert.equal(parseOrderInput(b, new Date(2026, 11, 8, 10, 0)).ok, false);
  b.delivery.slot = "14.00–16.00"; assert.equal(parseOrderInput(b, new Date(2026, 11, 8, 10, 0)).ok, true);
});
test("jakartaNow reads Asia/Jakarta wall clock", () => {
  const t = jakartaNow(new Date("2026-12-08T17:30:00Z")); // 00:30 next day in WIB
  assert.equal(t.getDate(), 9); assert.equal(t.getHours(), 0);
});
test("rate limiter blocks after the limit and recovers", () => {
  for (let i = 0; i < 3; i++) assert.equal(rateLimited("k", 3, 1000, 1000 + i), false);
  assert.equal(rateLimited("k", 3, 1000, 1500), true);
  assert.equal(rateLimited("k", 3, 1000, 2600), false);
});

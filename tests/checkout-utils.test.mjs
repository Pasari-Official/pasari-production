import test from "node:test";
import assert from "node:assert/strict";
import { getAvailableSlots, getTomorrowDate, isValidOptionalEmail, isValidWhatsApp, localDate } from "../lib/checkout-utils.ts";

test("same-day slots only include windows whose start time is still ahead", () => {
  const now = new Date(2026, 11, 8, 14, 1);
  assert.deepEqual(getAvailableSlots("same-day", "2026-12-08", now), ["16.00–18.00", "18.00–20.00"]);
});

test("same-day is unavailable for a different date", () => {
  const now = new Date(2026, 11, 8, 8, 0);
  assert.deepEqual(getAvailableSlots("same-day", "2026-12-09", now), []);
});

test("scheduled delivery starts tomorrow and supports future dates", () => {
  const now = new Date(2026, 11, 8, 20, 30);
  assert.equal(getTomorrowDate(now), "2026-12-09");
  assert.equal(getAvailableSlots("scheduled", "2026-12-08", now).length, 0);
  assert.equal(getAvailableSlots("scheduled", "2026-12-10", now).length, 5);
});

test("date formatter uses local calendar date", () => {
  assert.equal(localDate(new Date(2026, 0, 3, 12)), "2026-01-03");
});

test("WhatsApp accepts Indonesian local and international formats", () => {
  assert.equal(isValidWhatsApp("0812 3456 7890"), true);
  assert.equal(isValidWhatsApp("+62 812-3456-7890"), true);
  assert.equal(isValidWhatsApp("08123"), false);
  assert.equal(isValidWhatsApp("1234567890"), false);
});

test("optional email allows blank but rejects malformed addresses", () => {
  assert.equal(isValidOptionalEmail(""), true);
  assert.equal(isValidOptionalEmail("buyer@example.com"), true);
  assert.equal(isValidOptionalEmail("buyer@"), false);
  assert.equal(isValidOptionalEmail("buyer.example.com"), false);
});

test("catalogue has unique product IDs/slugs and every product maps to a category", async () => {
  const { products, categories } = await import("../lib/data.ts");
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  assert.equal(new Set(products.map((p) => p.slug)).size, products.length);
  for (const product of products) {
    assert.ok(categories.some((category) => category.name === product.category), `${product.name} has a valid category`);
    assert.ok(product.price > 0, `${product.name} has a positive price`);
    assert.ok(product.image.startsWith("https://"), `${product.name} has an HTTPS image`);
  }
});

test("representative guest checkout totals are consistent", async () => {
  const { products } = await import("../lib/data.ts");
  const bayam = products.find((p) => p.slug === "bayam-hijau");
  const eggs = products.find((p) => p.slug === "telur-negeri");
  assert.ok(bayam && eggs);
  const orderLines = [{ product: bayam, qty: 2 }, { product: eggs, qty: 1 }];
  const subtotal = orderLines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const shipping = 12000;
  assert.equal(subtotal, 41500);
  assert.equal(subtotal + shipping, 53500);
  assert.equal(orderLines.reduce((sum, line) => sum + line.qty, 0), 3);
});

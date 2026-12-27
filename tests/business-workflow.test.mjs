import test from "node:test";
import assert from "node:assert/strict";
import { buildOrderFromCart, resolveBusinessUnitPrice } from "../lib/data-access/business.ts";
import { MOCK_BUSINESSES } from "../lib/mock-data/business.ts";

test("B2B pricing priority: contract > tier > wholesale", () => {
  const prod = {
    id: 13,
    businessId: "biz-1",
    sku: "PAS-0013",
    slug: "boneless-dada-ayam",
    name: "Boneless Dada Ayam",
    category: "Daging",
    unit: "1 kg",
    moq: 2,
    stock: 100,
    wholesalePrice: 24840,
    tiers: [
      { minQty: 5, unitPrice: 23760 },
      { minQty: 20, unitPrice: 22410 },
    ],
    contractPrice: 25000,
    image: "",
  };
  assert.equal(resolveBusinessUnitPrice(prod, 25), 25000);
  const noContract = { ...prod, contractPrice: undefined };
  assert.equal(resolveBusinessUnitPrice(noContract, 2), 24840);
  assert.equal(resolveBusinessUnitPrice(noContract, 5), 23760);
  assert.equal(resolveBusinessUnitPrice(noContract, 20), 22410);
});

test("B2B order above approval threshold enters pending_approval", () => {
  const biz = MOCK_BUSINESSES[0];
  const order = buildOrderFromCart({
    business: biz,
    branchId: "br-1",
    branchName: "Cabang Utama",
    createdBy: "Andi",
    items: [
      {
        product: {
          id: 7,
          businessId: biz.id,
          sku: "PAS-0007",
          slug: "beras-premium",
          name: "Beras Premium",
          category: "Sembako",
          unit: "5 kg",
          moq: 2,
          stock: 100,
          wholesalePrice: 75000,
          tiers: [],
          image: "",
        },
        qty: 40,
      },
    ],
    deliveryDate: "2026-12-28",
    deliverySlot: "06.00–08.00",
    paymentMethod: "transfer",
  });
  assert.equal(order.status, "pending_approval");
  assert.equal(order.vatAmount, Math.round((3_000_000 * biz.vatRatePct) / 100));
});

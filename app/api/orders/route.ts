import { NextResponse } from "next/server";
import { products as staticProducts } from "@/lib/data";
import { allowsDemoMode, isInsforgeAdminConfigured } from "@/lib/insforge/config";
import { getAdminClient } from "@/lib/insforge/server";
import { SHIPPING_FEE, parseOrderInput, parseStockError, rateLimited } from "@/lib/orders";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`order:${ip}`)) return json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, 429);

  const text = await request.text();
  if (text.length > 50_000) return json({ error: "Permintaan terlalu besar." }, 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }

  const parsed = parseOrderInput(body);
  if (!parsed.ok) return json({ error: parsed.errors[0], errors: parsed.errors }, 422);
  const { customer, delivery, payment, items } = parsed.value;

  if (!isInsforgeAdminConfigured()) {
    if (!allowsDemoMode()) return json({ error: "Layanan pemesanan belum tersedia." }, 503);
    // Development without a backend: price from the local catalog, clearly flagged as demo.
    const lines = items.map((i) => { const p = staticProducts.find((x) => x.id === i.id); return p ? { id: p.id, name: p.name, unit: p.unit, unitPrice: p.price, qty: i.qty, lineTotal: p.price * i.qty } : null; });
    if (lines.some((l) => !l)) return json({ error: "Produk tidak tersedia." }, 422);
    const subtotal = lines.reduce((s, l) => s + l!.lineTotal, 0);
    return json({ demo: true, ref: `PSR-DEMO-${Date.now().toString().slice(-7)}`, subtotal, shippingFee: SHIPPING_FEE, total: subtotal + SHIPPING_FEE, items: lines });
  }

  const { data, error } = await getAdminClient().database.rpc("create_store_order", {
    p_customer: customer, p_delivery: delivery, p_payment: payment, p_items: items, p_shipping_fee: SHIPPING_FEE,
  });
  if (error) {
    // Stock shortage: 409 with the product and what is left, so the cart can be corrected automatically.
    const stock = parseStockError(error.message);
    if (stock || error.code === "PS001") return json({ error: stock?.message ?? "Stok tidak mencukupi.", code: "out_of_stock", productId: stock?.productId ?? null, available: stock?.available ?? 0 }, 409);
    // Business-rule errors raised by the function carry safe, user-facing Indonesian messages.
    if (error.code === "P0002" || error.code === "22023") return json({ error: error.message }, 422);
    console.error("[orders] create_store_order failed", { code: error.code, message: error.message });
    return json({ error: "Pesanan belum dapat diproses. Silakan coba lagi." }, 500);
  }
  return json({ demo: false, ...(data as Record<string, unknown>) }, 201);
}

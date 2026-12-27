import { NextResponse } from "next/server";
import { products as staticProducts } from "@/lib/data";
import { allowsDemoMode, isDbConfigured } from "@/lib/db/config";
import { query } from "@/lib/db/pool";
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

  if (!isDbConfigured()) {
    if (!allowsDemoMode()) return json({ error: "Layanan pemesanan belum tersedia." }, 503);
    const lines = items.map((i) => { const p = staticProducts.find((x) => x.id === i.id); return p ? { id: p.id, name: p.name, unit: p.unit, unitPrice: p.price, qty: i.qty, lineTotal: p.price * i.qty } : null; });
    if (lines.some((l) => !l)) return json({ error: "Produk tidak tersedia." }, 422);
    const subtotal = lines.reduce((s, l) => s + l!.lineTotal, 0);
    return json({ demo: true, ref: `PSR-DEMO-${Date.now().toString().slice(-7)}`, subtotal, shippingFee: SHIPPING_FEE, total: subtotal + SHIPPING_FEE, items: lines });
  }

  try {
    const { rows } = await query<{ create_store_order: Record<string, unknown> }>(
      "SELECT public.create_store_order($1::jsonb, $2::jsonb, $3::text, $4::jsonb, $5::integer) AS create_store_order",
      [JSON.stringify(customer), JSON.stringify(delivery), payment, JSON.stringify(items), SHIPPING_FEE]
    );
    return json({ demo: false, ...(rows[0]?.create_store_order ?? {}) }, 201);
  } catch (err) {
    const pgErr = err as { code?: string; message?: string };
    const message = pgErr?.message ?? "";
    const stock = parseStockError(message);
    if (stock || pgErr.code === "PS001") {
      return json({ error: stock?.message ?? "Stok tidak mencukupi.", code: "out_of_stock", productId: stock?.productId ?? null, available: stock?.available ?? 0 }, 409);
    }
    if (pgErr.code === "P0002" || pgErr.code === "22023") return json({ error: message }, 422);
    console.error("[orders] create_store_order failed", { code: pgErr.code, message });
    return json({ error: "Pesanan belum dapat diproses. Silakan coba lagi." }, 500);
  }
}

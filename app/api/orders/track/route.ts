import { NextResponse } from "next/server";
import { isInsforgeAdminConfigured } from "@/lib/insforge/config";
import { getAdminClient } from "@/lib/insforge/server";
import { normalizePhone, rateLimited } from "@/lib/orders";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const NOT_FOUND = "Pesanan tidak ditemukan. Periksa nomor pesanan dan nomor WhatsApp Anda.";

/** Guest tracking: order reference + the phone number used at checkout (both must match). */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`track:${ip}`, 15)) return json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, 429);
  if (!isInsforgeAdminConfigured()) return json({ error: "Pelacakan pesanan belum tersedia." }, 503);

  let body: { ref?: unknown; phone?: unknown };
  try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }
  const ref = typeof body.ref === "string" ? body.ref.trim().toUpperCase() : "";
  const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : "";
  if (!/^PSR-\d{4}-\d{4}-\d{3,}$/.test(ref) || !/^\+?[0-9]{8,15}$/.test(phone)) return json({ error: NOT_FOUND }, 404);

  const { data, error } = await getAdminClient().database
    .from("store_orders")
    .select("ref, status, created_at, reserved_until, delivery_type, delivery_date, delivery_slot, payment_method, subtotal, shipping_fee, total, store_order_items(product_name, unit, unit_price, qty, line_total)")
    .eq("ref", ref).eq("phone", phone).limit(1);
  if (error) { console.error("[track] query failed", error.code); return json({ error: "Pelacakan belum dapat diproses." }, 500); }
  if (!data?.length) return json({ error: NOT_FOUND }, 404);   // same answer for wrong ref and wrong phone
  return json({ order: data[0] });
}

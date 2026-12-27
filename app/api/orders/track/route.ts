import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/db/config";
import { query } from "@/lib/db/pool";
import { normalizePhone, rateLimited } from "@/lib/orders";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const NOT_FOUND = "Pesanan tidak ditemukan. Periksa nomor pesanan dan nomor WhatsApp Anda.";

/** Guest tracking: order reference + the phone number used at checkout (both must match). */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`track:${ip}`, 15)) return json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, 429);
  if (!isDbConfigured()) return json({ error: "Pelacakan pesanan belum tersedia." }, 503);

  let body: { ref?: unknown; phone?: unknown };
  try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }
  const ref = typeof body.ref === "string" ? body.ref.trim().toUpperCase() : "";
  const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : "";
  if (!/^PSR-\d{4}-\d{4}-\d{3,}$/.test(ref) || !/^\+?[0-9]{8,15}$/.test(phone)) return json({ error: NOT_FOUND }, 404);

  try {
    const { rows } = await query(
      `SELECT o.ref, o.status, o.created_at, o.reserved_until, o.delivery_type, o.delivery_date, o.delivery_slot,
              o.payment_method, o.subtotal, o.shipping_fee, o.total,
              COALESCE(
                (SELECT json_agg(json_build_object(
                  'product_name', i.product_name,
                  'unit', i.unit,
                  'unit_price', i.unit_price,
                  'qty', i.qty,
                  'line_total', i.line_total
                )) FROM public.store_order_items i WHERE i.order_id = o.id),
                '[]'::json
              ) AS store_order_items
       FROM public.store_orders o
       WHERE o.ref = $1 AND o.phone = $2
       LIMIT 1`,
      [ref, phone]
    );
    if (!rows.length) return json({ error: NOT_FOUND }, 404);
    return json({ order: rows[0] });
  } catch (err) {
    const pgErr = err as { code?: string };
    console.error("[track] query failed", pgErr.code);
    return json({ error: "Pelacakan belum dapat diproses." }, 500);
  }
}

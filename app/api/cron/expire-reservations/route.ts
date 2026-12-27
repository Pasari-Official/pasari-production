import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/db/config";
import { query } from "@/lib/db/pool";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Scheduler hook (every 5–15 minutes): cancels unpaid online orders past their 24h window and returns the stock.
 * Authenticate with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !isDbConfigured()) return json({ error: "Not configured" }, 503);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ error: "Unauthorized" }, 401);

  try {
    const { rows } = await query<{ expire_store_reservations: number }>("SELECT public.expire_store_reservations() AS expire_store_reservations");
    return json({ released: Number(rows[0]?.expire_store_reservations ?? 0) });
  } catch (err) {
    const pgErr = err as { code?: string };
    console.error("[cron] expire_store_reservations failed", pgErr.code);
    return json({ error: "Failed" }, 500);
  }
}

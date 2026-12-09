import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isInsforgeAdminConfigured } from "@/lib/insforge/config";
import { getAdminClient } from "@/lib/insforge/server";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Scheduler hook (every 5–15 minutes): cancels unpaid online orders past their 24h window and returns the stock.
 * Authenticate with `Authorization: Bearer $CRON_SECRET` (Vercel Cron sends this automatically when CRON_SECRET is set).
 * Checkout also sweeps opportunistically, so this only keeps the public availability numbers fresh.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !isInsforgeAdminConfigured()) return json({ error: "Not configured" }, 503);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ error: "Unauthorized" }, 401);

  const { data, error } = await getAdminClient().database.rpc("expire_store_reservations");
  if (error) { console.error("[cron] expire_store_reservations failed", error.code); return json({ error: "Failed" }, 500); }
  return json({ released: Number(data) });
}

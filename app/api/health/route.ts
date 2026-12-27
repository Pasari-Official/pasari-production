import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/db/config";
import { query } from "@/lib/db/pool";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ ok: true, db: "demo" }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
  try {
    await query("SELECT 1");
    return NextResponse.json({ ok: true, db: "ok" }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[health] database check failed", err);
    return NextResponse.json({ ok: false, db: "error" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

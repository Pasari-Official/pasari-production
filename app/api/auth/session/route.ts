import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/insforge/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const customer = await getCustomerSession();
  return NextResponse.json(
    { authenticated: Boolean(customer), customer },
    { headers: { "Cache-Control": "no-store" } },
  );
}

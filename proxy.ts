import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@insforge/sdk/ssr/middleware";
import { isInsforgeConfigured } from "@/lib/insforge/config";

// Keeps the staff session fresh (refresh-token rotation) before /admin renders.
export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  if (!isInsforgeConfigured()) return response;
  await updateSession({ requestCookies: request.cookies, responseCookies: response.cookies });
  return response;
}

export const config = { matcher: ["/admin/:path*", "/masuk"] };

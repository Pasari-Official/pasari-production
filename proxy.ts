import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@insforge/sdk/ssr/middleware";
import { isInsforgeConfigured } from "@/lib/insforge/config";

// Keeps sessions fresh (refresh-token rotation) and gates /checkout behind /portal login.
export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  if (!isInsforgeConfigured()) return response;

  try {
    await updateSession({ requestCookies: request.cookies, responseCookies: response.cookies });
  } catch {
    // Keep serving the page if InsForge auth gateway is temporarily unreachable.
  }

  if (request.nextUrl.pathname === "/checkout") {
    const hasAccess = Boolean(request.cookies.get("insforge_access_token")?.value);
    const hasRefresh = Boolean(request.cookies.get("insforge_refresh_token")?.value);
    if (!hasAccess && !hasRefresh) {
      const portalUrl = new URL("/portal", request.url);
      portalUrl.searchParams.set("next", "/checkout");
      portalUrl.searchParams.set("reason", "checkout");
      return NextResponse.redirect(portalUrl);
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/masuk", "/portal/:path*", "/akun/:path*", "/checkout", "/keranjang", "/pesanan"],
};

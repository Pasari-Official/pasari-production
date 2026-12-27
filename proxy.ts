import { NextResponse, type NextRequest } from "next/server";

// Session cookies are verified directly in server components/actions via lib/db/auth.ts.
export async function proxy(request: NextRequest) {
  return NextResponse.next({ request });
}

export const config = { matcher: ["/admin/:path*", "/masuk"] };

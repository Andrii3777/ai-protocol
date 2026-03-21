import { NextResponse, type NextRequest } from "next/server";

import { BETTER_AUTH_SESSION_COOKIE } from "@/lib/auth-constants";

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  const hasSessionCookie = request.cookies.has(BETTER_AUTH_SESSION_COOKIE);

  if (!hasSessionCookie) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};

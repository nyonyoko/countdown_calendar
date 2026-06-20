import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const session = request.cookies.get("daymark_session");
  const protectedPath = request.nextUrl.pathname.startsWith("/app") ||
    request.nextUrl.pathname.startsWith("/admin");
  if (protectedPath && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if ((request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/register") && session) {
    return NextResponse.redirect(new URL("/app", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*", "/admin/:path*", "/login", "/register"] };

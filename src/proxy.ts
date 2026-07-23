import { NextRequest, NextResponse } from "next/server";
import { verifySessionCookie } from "@/lib/auth/session";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic =
    pathname === "/login" ||
    pathname.startsWith("/api/login") ||
    pathname.startsWith("/serwist");
  const cookie = request.cookies.get("kovu_session")?.value;
  const isAuthed = cookie ? verifySessionCookie(cookie) : false;

  if (!isPublic && !isAuthed) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons|serwist).*)",
  ],
};

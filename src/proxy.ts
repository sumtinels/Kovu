import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

// Kovu's access gate. Next.js 16 renamed `middleware.ts` to `proxy.ts` (same
// mechanism, runs before every matched request) — see AGENTS.md.
//
// Firestore rules only require *some* Firebase anonymous session (see
// firestore.rules), so without this gate anyone with the URL can open the
// app and read/write real habit data. This is the actual access control.
export async function proxy(request: NextRequest) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    // Fail closed: an unconfigured secret must never silently open the gate.
    return new NextResponse("Kovu is misconfigured (missing SESSION_SECRET).", { status: 500 });
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authorized = await verifySessionToken(token, secret);
  if (authorized) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    // Everything except: the login page/API, static assets, PWA files, and
    // the service worker route (which must load unauthenticated so it can
    // register and receive push notifications).
    "/((?!login|api/session|_next/static|_next/image|favicon.ico|manifest.json|sw\\.js|serwist|icons|sprites).*)",
  ],
};

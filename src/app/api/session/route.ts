import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/lib/auth/session";
import { clearAttempts, clientKeyFromRequest, isLockedOut, recordFailedAttempt } from "@/lib/auth/rateLimit";

// bcryptjs needs the Node.js runtime (not Edge, where middleware.ts runs).
export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.SESSION_SECRET;
  // Base64-encoded in env: Next.js's env loader (@next/env) does shell-style
  // $VAR interpolation on every .env value at load time, and a raw bcrypt
  // hash (full of `$2b$10$...`) gets silently mangled by that before it ever
  // reaches process.env. Base64 has no `$`, so it survives intact.
  const passcodeHashB64 = process.env.APP_PASSCODE_HASH_B64;
  if (!secret || !passcodeHashB64) {
    return NextResponse.json({ error: "Kovu is misconfigured." }, { status: 500 });
  }
  const passcodeHash = Buffer.from(passcodeHashB64, "base64").toString("utf8");

  const clientKey = clientKeyFromRequest(request);
  if (isLockedOut(clientKey)) {
    return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const passcode = typeof body?.passcode === "string" ? body.passcode : "";
  if (!passcode) {
    return NextResponse.json({ error: "Enter a passcode." }, { status: 400 });
  }

  const valid = await bcrypt.compare(passcode, passcodeHash);
  if (!valid) {
    recordFailedAttempt(clientKey);
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }

  clearAttempts(clientKey);
  const token = await createSessionToken(secret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

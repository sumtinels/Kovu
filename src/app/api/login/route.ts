import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const { passcode } = await request.json();
  const cookie = await createSessionCookie(passcode);

  if (!cookie) {
    return NextResponse.json({ error: "Incorrect passcode" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("kovu_session", cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

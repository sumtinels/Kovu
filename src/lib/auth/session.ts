import bcrypt from "bcryptjs";
import { createHmac, timingSafeEqual } from "crypto";

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export async function createSessionCookie(passcode: string): Promise<string | null> {
  const hash = process.env.APP_PASSCODE_HASH ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  const isValid = await bcrypt.compare(passcode, hash);
  if (!isValid) return null;

  const payload = "authenticated";
  const signature = sign(payload, secret);
  return `${payload}.${signature}`;
}

export function verifySessionCookie(cookie: string): boolean {
  const secret = process.env.SESSION_SECRET ?? "";
  const [payload, signature] = cookie.split(".");
  if (!payload || !signature) return false;

  const expectedSignature = sign(payload, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expectedSignature);
  if (a.length !== b.length) return false;

  return payload === "authenticated" && timingSafeEqual(a, b);
}

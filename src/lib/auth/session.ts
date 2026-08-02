// Signs/verifies Kovu's session cookie with HMAC-SHA256 via Web Crypto so it
// works in both the Edge middleware runtime and the Node.js API route runtime
// (Node's `crypto` module isn't available in the former). This only proves
// "whoever set this cookie knew SESSION_SECRET at the time" — the passcode
// check itself happens once, in the login API route, via bcrypt.

// Must be named exactly "__session" — Firebase Hosting's CDN only forwards
// a cookie by that literal name to the underlying Cloud Functions/Cloud Run
// backend; every other cookie name is silently stripped before the request
// reaches the app (confirmed in firebase-tools' own hosting proxy source,
// node_modules/firebase-tools/lib/hosting/proxy.js). Any other name means
// proxy.ts never sees the session, no matter how correct the rest of the
// auth logic is.
export const SESSION_COOKIE_NAME = "__session";
// Long-lived on purpose: Kovu is a single-user app and re-entering a
// passcode on every visit would be pure friction, not security.
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionToken(secret: string, issuedAtMs = Date.now()): Promise<string> {
  const key = await hmacKey(secret);
  const payload = String(issuedAtMs);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${payload}.${base64UrlEncode(new Uint8Array(signature))}`;
}

export async function verifySessionToken(token: string | undefined, secret: string): Promise<boolean> {
  if (!token) return false;
  const [payload, signatureB64] = token.split(".");
  if (!payload || !signatureB64) return false;

  const issuedAtMs = Number(payload);
  if (!Number.isFinite(issuedAtMs)) return false;
  if (Date.now() - issuedAtMs > SESSION_MAX_AGE_SECONDS * 1000) return false;

  const key = await hmacKey(secret);
  try {
    const signature = base64UrlDecode(signatureB64);
    const signatureBuffer = new ArrayBuffer(signature.byteLength);
    new Uint8Array(signatureBuffer).set(signature);
    return await crypto.subtle.verify("HMAC", key, signatureBuffer, new TextEncoder().encode(payload));
  } catch {
    return false;
  }
}

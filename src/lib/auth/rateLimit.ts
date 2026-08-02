// Per-IP lockout for the passcode endpoint. Kovu's passcode is short (a PIN,
// not a long secret), so without this a script can just try all ~10,000
// combinations in seconds — this is the only thing standing between that
// and an actual gate. In-memory only: fine for a single-instance personal
// app, resets on a cold start, which just means a fresh allowance, not a
// bypass.
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

interface AttemptRecord {
  count: number;
  lockedUntil: number;
}

const attempts = new Map<string, AttemptRecord>();

export function clientKeyFromRequest(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}

export function isLockedOut(key: string): boolean {
  const record = attempts.get(key);
  return record !== undefined && record.lockedUntil > Date.now();
}

export function recordFailedAttempt(key: string): void {
  const record = attempts.get(key) ?? { count: 0, lockedUntil: 0 };
  record.count += 1;
  if (record.count >= MAX_ATTEMPTS) {
    record.lockedUntil = Date.now() + LOCKOUT_MS;
    record.count = 0;
  }
  attempts.set(key, record);
}

export function clearAttempts(key: string): void {
  attempts.delete(key);
}

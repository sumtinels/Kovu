// firebase/auth must be statically imported here, and this module must only
// ever be imported from client components — never from src/lib/firebase/client.ts
// (which emulator-backed Jest tests also import). A dynamic import() of
// firebase/auth from client.ts previously caused Turbopack to split it into
// a separate module-instantiation context with its own @firebase/app
// registry, so getAuth() couldn't see the app Firestore had registered
// (surfacing as `auth/configuration-not-found` in production). A plain
// top-level import in a dedicated, browser-only module avoids that seam.
import { getAuth, signInAnonymously } from "firebase/auth";
import { getFirebaseApp, isEmulatorMode } from "./client";

// Production Firestore rules require request.auth != null (see
// firestore.prod.rules) — Kovu has no per-user identity of its own (there's
// no page-level gate right now), so an anonymous session is the lightweight
// credential that satisfies the rule. Skipped against the emulator, which
// uses its own permissive local-only ruleset and doesn't need a real
// network auth call.
let authReadyPromise: Promise<void> | null = null;

// Every Firestore-reading component must await this before its first
// read/write — otherwise it races the anonymous sign-in and can issue a
// permission-denied request that silently leaves the UI empty (Firestore's
// offline cache doesn't auto-retry a rejected read once auth completes).
export function ensureAnonymousAuth(): Promise<void> {
  if (authReadyPromise) return authReadyPromise;

  if (isEmulatorMode()) {
    authReadyPromise = Promise.resolve();
    return authReadyPromise;
  }

  const auth = getAuth(getFirebaseApp());
  if (auth.currentUser) {
    authReadyPromise = Promise.resolve();
    return authReadyPromise;
  }

  authReadyPromise = signInAnonymously(auth)
    .then(() => undefined)
    .catch((error) => {
      console.error("Kovu: anonymous Firebase sign-in failed", error);
    });
  return authReadyPromise;
}

import { initializeApp, getApps, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
  type Firestore,
} from "firebase/firestore";

function getFirebaseConfig(): FirebaseOptions {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    // Falls back to a "demo-" project id so the Firestore emulator (which
    // requires no real credentials for demo projects) works out of the box
    // in tests/local dev when NEXT_PUBLIC_FIREBASE_PROJECT_ID isn't set.
    // Read lazily (not at module load) so tests can set a unique project id
    // per file, isolating them from each other in the shared emulator.
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-kovu",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
}

let appSingleton: FirebaseApp | null = null;
let firestoreSingleton: Firestore | null = null;

// Shared by getFirestoreClient() and ensureAnonymousAuth() (a separate module
// — see its file comment for why firebase/auth must never be imported here).
export function getFirebaseApp(): FirebaseApp {
  if (!appSingleton) {
    appSingleton = getApps().length ? getApps()[0] : initializeApp(getFirebaseConfig());
  }
  return appSingleton;
}

export function isEmulatorMode(): boolean {
  return Boolean(process.env.FIRESTORE_EMULATOR_HOST);
}

export function getFirestoreClient(): Firestore {
  if (firestoreSingleton) return firestoreSingleton;

  const app = getFirebaseApp();

  firestoreSingleton = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });

  // The Firebase Web SDK does not read FIRESTORE_EMULATOR_HOST (that's an
  // admin-SDK/gRPC-only convention) — it must be pointed at the emulator
  // explicitly, or it silently tries to reach production Firestore.
  const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
  if (emulatorHost) {
    const [host, portStr] = emulatorHost.split(":");
    connectFirestoreEmulator(firestoreSingleton, host, Number(portStr));
  }

  return firestoreSingleton;
}

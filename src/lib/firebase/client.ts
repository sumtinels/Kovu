import { initializeApp, getApps, type FirebaseOptions } from "firebase/app";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  // Falls back to a "demo-" project id so the Firestore emulator (which
  // requires no real credentials for demo projects) works out of the box
  // in tests/local dev when NEXT_PUBLIC_FIREBASE_PROJECT_ID isn't set.
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-kovu",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let firestoreSingleton: Firestore | null = null;

export function getFirestoreClient(): Firestore {
  if (firestoreSingleton) return firestoreSingleton;

  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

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

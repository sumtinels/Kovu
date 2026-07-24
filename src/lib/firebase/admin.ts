import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let adminApp: App | null = null;

export function getFirestoreAdmin(): Firestore {
  if (!adminApp) {
    adminApp = getApps().length
      ? getApps()[0]
      : initializeApp({
          credential: cert({
            // Firebase Functions rejects env var names with a FIREBASE_ prefix
            // (reserved), so these are named ADMIN_SDK_* instead of FIREBASE_ADMIN_*.
            projectId: process.env.ADMIN_SDK_PROJECT_ID,
            clientEmail: process.env.ADMIN_SDK_CLIENT_EMAIL,
            privateKey: (process.env.ADMIN_SDK_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
          }),
        });
  }

  return getFirestore(adminApp);
}

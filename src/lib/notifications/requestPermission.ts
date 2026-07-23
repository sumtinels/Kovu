import { getMessaging, getToken } from "firebase/messaging";
import { doc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";

/**
 * Requests notification permission and, if granted, registers an FCM token
 * for this device.
 *
 * Background push delivery is handled by the app's single existing service
 * worker (src/app/sw.ts, served at /serwist/sw.js — see that file's `push`
 * and `notificationclick` listeners), not by a separate
 * firebase-messaging-sw.js. Firebase's `getToken()` defaults to
 * auto-registering its own /firebase-messaging-sw.js at a dedicated scope
 * when no `serviceWorkerRegistration` is passed, so we explicitly hand it
 * the already-registered Serwist registration instead — this keeps exactly
 * one service worker registration/scope for the whole app.
 */
export async function requestNotificationPermission(): Promise<string | null> {
  // Touch the Firestore client first so the same Firebase app instance backs messaging.
  const db = getFirestoreClient();

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return null;

  const registration = await navigator.serviceWorker.ready;

  const messaging = getMessaging();
  const token = await getToken(messaging, {
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
  if (!token) return null;

  await setDoc(doc(db, "deviceTokens", token), { createdAt: new Date().toISOString() });
  return token;
}

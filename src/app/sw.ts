/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
});

serwist.addEventListeners();

// --- Push notifications (Task 13) ---------------------------------------
//
// The app has exactly one service worker registration (this file, served at
// /serwist/sw.js — see src/app/serwist/[path]/route.ts and the
// <SerwistProvider swUrl="/serwist/sw.js"> in src/app/layout.tsx). Rather
// than adding a second, competing firebase-messaging-sw.js, background FCM
// push delivery is handled here with the plain Push API: FCM's web push
// messages arrive as standard `push` events regardless of whether the
// receiving worker uses the firebase-messaging-compat scripts, so we parse
// the JSON payload ourselves and show the notification directly. Serwist's
// `addEventListeners()` above does not register `push` or
// `notificationclick` listeners (confirmed by inspecting
// node_modules/serwist/dist/index.mjs), so this does not conflict with it.
//
// The client obtains its FCM token via `getToken(messaging, {
// serviceWorkerRegistration })`, explicitly passing this same registration
// (see src/lib/notifications/requestPermission.ts) instead of letting the
// Firebase SDK auto-register its own /firebase-messaging-sw.js.

type PushNotificationPayload = {
  notification?: { title?: string; body?: string; icon?: string };
  data?: Record<string, string>;
};

self.addEventListener("push", (event: PushEvent) => {
  let payload: PushNotificationPayload = {};
  try {
    payload = event.data?.json() ?? {};
  } catch {
    // Non-JSON or empty push payload — fall back to defaults below.
  }

  const title = payload.notification?.title ?? "Kovu";
  const body = payload.notification?.body ?? "You have habits waiting for you.";
  const icon = payload.notification?.icon ?? "/icons/icon-192.png";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      data: payload.data ?? {},
    }),
  );
});

self.addEventListener("notificationclick", (event: NotificationEvent) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      const existing = clientList.find((c) => "focus" in c);
      if (existing) return (existing as WindowClient).focus();
      return self.clients.openWindow("/");
    }),
  );
});

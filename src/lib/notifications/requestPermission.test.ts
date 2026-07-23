import { requestNotificationPermission } from "./requestPermission";

jest.mock("firebase/messaging", () => ({
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(() => Promise.resolve("fake-fcm-token")),
}));

jest.mock("firebase/firestore", () => ({
  // getFirestoreClient() (src/lib/firebase/client.ts) also calls these — it
  // normally runs under the Node test environment (real Firestore/grpc needs
  // Node globals jsdom lacks), but this suite needs jsdom for
  // Notification/navigator.serviceWorker, so every firebase/firestore export
  // it touches must be stubbed rather than left to hit the real SDK.
  initializeFirestore: jest.fn(() => ({})),
  persistentLocalCache: jest.fn(() => ({})),
  persistentMultipleTabManager: jest.fn(() => ({})),
  connectFirestoreEmulator: jest.fn(),
  doc: jest.fn(),
  setDoc: jest.fn(() => Promise.resolve()),
}));

describe("requestNotificationPermission", () => {
  beforeEach(() => {
    // @ts-expect-error test override of a read-only browser API
    global.Notification = { requestPermission: jest.fn(() => Promise.resolve("granted")) };

    Object.defineProperty(global.navigator, "serviceWorker", {
      value: {
        ready: Promise.resolve({ scope: "/" }),
      },
      configurable: true,
    });
  });

  it("returns the FCM token when permission is granted", async () => {
    const token = await requestNotificationPermission();
    expect(token).toBe("fake-fcm-token");
  });

  it("returns null when permission is denied", async () => {
    global.Notification.requestPermission = jest.fn(() => Promise.resolve("denied"));
    const token = await requestNotificationPermission();
    expect(token).toBeNull();
  });
});

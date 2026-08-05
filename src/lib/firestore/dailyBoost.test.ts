/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { getDailyBoost, getOrCreateDailyBoost } from "./dailyBoost";
import { createHabit } from "./habits";
import { resetEmulatorProject } from "./testUtils/emulator";

describe("dailyBoost Firestore module", () => {
  beforeAll(async () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "demo-kovu-dailyboost";
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8088";
    await resetEmulatorProject("demo-kovu-dailyboost");
  });

  it("returns null for a date with no boost yet", async () => {
    const result = await getDailyBoost("2026-09-01");
    expect(result).toBeNull();
  });

  it("creates and persists a daily boost when none exists", async () => {
    const habitA = await createHabit({
      categoryId: "health",
      name: "Stretch",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });

    const boost = await getOrCreateDailyBoost("2026-09-02", [habitA]);
    expect(boost.habitId).toBe(habitA.id);
    expect(boost.date).toBe("2026-09-02");

    const fetched = await getDailyBoost("2026-09-02");
    expect(fetched).toEqual(boost);
  });

  it("returns the existing boost on subsequent calls for the same date, ignoring the new habit list", async () => {
    const habitA = await createHabit({
      categoryId: "health",
      name: "Read",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    const first = await getOrCreateDailyBoost("2026-09-03", [habitA]);

    const habitB = await createHabit({
      categoryId: "learning",
      name: "Study",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    const second = await getOrCreateDailyBoost("2026-09-03", [habitB]);

    expect(second.habitId).toBe(first.habitId);
  });
});

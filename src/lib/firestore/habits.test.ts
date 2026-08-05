/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { collection, getDocs, query, where } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { createHabit, checkInHabit } from "./habits";
import { resetEmulatorProject } from "./testUtils/emulator";

describe("habits Firestore module", () => {
  beforeAll(async () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "demo-kovu-habits";
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8088";
    await resetEmulatorProject("demo-kovu-habits");
  });

  it("creates a habit with zeroed streaks", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Drink water",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    expect(habit.currentStreak).toBe(0);
    expect(habit.longestStreak).toBe(0);
    expect(habit.id).toBeTruthy();
  });

  it("creates a habit with the given icon", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Drink water",
      icon: "💧",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    expect(habit.icon).toBe("💧");
  });

  it("defaults the icon when none is given", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Stretch",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    expect(habit.icon).toBe("⭐");
  });

  it("defaults questId to null when none is given", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Stretch",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    expect(habit.questId).toBeNull();
  });

  it("persists the given questId", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Drink water",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
      questId: "morning_ritual",
    });
    expect(habit.questId).toBe("morning_ritual");
  });

  it("checking in updates the habit's current streak to 1", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Stretch",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    const result = await checkInHabit(habit.id, "2026-07-23");
    expect(result.habit.currentStreak).toBe(1);
    expect(result.habit.longestStreak).toBe(1);
    expect(result.freezeConsumed).toBe(false);
  });

  it("checking in twice on the same date is idempotent: one checkIns doc, one streak award", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Read",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });

    const first = await checkInHabit(habit.id, "2026-07-23");
    const second = await checkInHabit(habit.id, "2026-07-23");

    expect(first.alreadyCheckedIn).toBe(false);
    expect(second.alreadyCheckedIn).toBe(true);
    expect(second.habit.currentStreak).toBe(1);
    expect(second.habit.longestStreak).toBe(1);

    const db = getFirestoreClient();
    const checkInsSnap = await getDocs(
      query(
        collection(db, "checkIns"),
        where("habitId", "==", habit.id),
        where("date", "==", "2026-07-23")
      )
    );
    expect(checkInsSnap.docs).toHaveLength(1);
  });
});

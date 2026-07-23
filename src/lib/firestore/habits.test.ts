/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { createHabit, checkInHabit } from "./habits";

describe("habits Firestore module", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080";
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
});

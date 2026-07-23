/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { performCheckIn } from "./checkInFlow";
import { createHabit } from "./habits";
import { createMilestone } from "./milestones";

describe("performCheckIn", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080";
  });

  it("awards a badge when a check-in completes a single_habit milestone", async () => {
    const habit = await createHabit({
      categoryId: "spirituality",
      name: "Meditate",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    await createMilestone({
      name: "1 day meditating",
      type: "single_habit",
      habitIds: [habit.id],
      targetStreak: 1,
    });

    const result = await performCheckIn(habit.id, "2026-07-23");

    expect(result.habit.currentStreak).toBe(1);
    expect(result.newlyAwardedBadges).toHaveLength(1);
    // 5 points for the check-in + 50 bonus points for completing the milestone.
    expect(result.progress.totalPoints).toBe(55);
    expect(result.progress.pointsByCategory.spirituality).toBe(5);
    expect(result.progress.streakFreezes).toBe(1);
  });

  it("does not re-award a badge on a subsequent check-in", async () => {
    const habit = await createHabit({
      categoryId: "spirituality",
      name: "Journal",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    await createMilestone({
      name: "1 day journaling",
      type: "single_habit",
      habitIds: [habit.id],
      targetStreak: 1,
    });

    await performCheckIn(habit.id, "2026-07-22");
    const second = await performCheckIn(habit.id, "2026-07-23");

    expect(second.newlyAwardedBadges).toHaveLength(0);
  });

  it("does not double-award points when checking in the same habit twice on the same date", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Walk",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });

    const first = await performCheckIn(habit.id, "2026-07-23");
    const second = await performCheckIn(habit.id, "2026-07-23");

    // The second check-in on the same date must be a no-op: no additional
    // points awarded beyond what the first check-in already granted.
    expect(second.progress.totalPoints).toBe(first.progress.totalPoints);
    expect(second.progress.pointsByCategory.health).toBe(
      first.progress.pointsByCategory.health
    );
    expect(second.habit.currentStreak).toBe(1);
    expect(second.newlyAwardedBadges).toHaveLength(0);
  });
});

/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { doc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { performCheckIn, performCheckOut } from "./checkInFlow";
import { createHabit } from "./habits";
import { createMilestone } from "./milestones";
import { getUserProgress } from "./userProgress";
import { resetEmulatorProject } from "./testUtils/emulator";

describe("performCheckIn", () => {
  beforeAll(async () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "demo-kovu-checkinflow";
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080";
    await resetEmulatorProject("demo-kovu-checkinflow");

    // The pre-existing tests below assert exact point totals and don't
    // involve boosted habits. But getOrCreateDailyBoost picks a boosted
    // habit at random (weighted by streak) the first time a date is seen,
    // and when only one habit exists yet (as is the case for the very
    // first check-in in this file) that pick is deterministic on the lone
    // habit itself, which would silently double its points and break the
    // assertions below. Pin these dates to a habit id that never exists so
    // the multiplier can never apply to these tests.
    const db = getFirestoreClient();
    await setDoc(doc(db, "dailyBoosts", "2026-07-22"), {
      date: "2026-07-22",
      habitId: "__no_boost__",
    });
    await setDoc(doc(db, "dailyBoosts", "2026-07-23"), {
      date: "2026-07-23",
      habitId: "__no_boost__",
    });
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

  it("doubles points when checking in that date's boosted habit", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Cold shower",
      kind: "positive",
      pointValue: 10,
      reminderTime: null,
    });

    // Pin the boost directly so this test doesn't depend on which habits
    // other tests have already created in the shared emulator.
    const db = getFirestoreClient();
    await setDoc(doc(db, "dailyBoosts", "2026-08-10"), { date: "2026-08-10", habitId: habit.id });

    const before = await getUserProgress();
    const result = await performCheckIn(habit.id, "2026-08-10");

    expect(result.progress.totalPoints - before.totalPoints).toBe(20);
    expect(result.progress.pointsByCategory.health - before.pointsByCategory.health).toBe(20);
  });

  it("reverses the doubled points when checking out a boosted habit", async () => {
    const habit = await createHabit({
      categoryId: "learning",
      name: "Read 10 pages",
      kind: "positive",
      pointValue: 10,
      reminderTime: null,
    });

    const db = getFirestoreClient();
    await setDoc(doc(db, "dailyBoosts", "2026-08-11"), { date: "2026-08-11", habitId: habit.id });

    const before = await getUserProgress();
    await performCheckIn(habit.id, "2026-08-11");
    const after = await performCheckOut(habit.id, "2026-08-11");

    expect(after.progress.totalPoints).toBe(before.totalPoints);
    expect(after.progress.pointsByCategory.learning).toBe(before.pointsByCategory.learning);
  });
});

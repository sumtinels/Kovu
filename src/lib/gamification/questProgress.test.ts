import { computeQuestProgress } from "./questProgress";
import type { Habit } from "@/lib/types";

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: "h1",
    categoryId: "health",
    questId: null,
    name: "Test habit",
    icon: "⭐",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("computeQuestProgress", () => {
  it("returns 0/0 with ratio 0 when no habits belong to the quest", () => {
    const result = computeQuestProgress("morning_ritual", [], new Set());
    expect(result).toEqual({ checkedInCount: 0, totalHabits: 0, ratio: 0 });
  });

  it("counts only habits assigned to the given quest", () => {
    const habits = [
      makeHabit({ id: "a", questId: "morning_ritual" }),
      makeHabit({ id: "b", questId: "train_body" }),
      makeHabit({ id: "c", questId: null }),
    ];
    const result = computeQuestProgress("morning_ritual", habits, new Set());
    expect(result.totalHabits).toBe(1);
  });

  it("counts checked-in habits and computes ratio", () => {
    const habits = [
      makeHabit({ id: "a", questId: "morning_ritual" }),
      makeHabit({ id: "b", questId: "morning_ritual" }),
    ];
    const result = computeQuestProgress("morning_ritual", habits, new Set(["a"]));
    expect(result).toEqual({ checkedInCount: 1, totalHabits: 2, ratio: 0.5 });
  });

  it("treats undefined questId (pre-migration habits) as unassigned", () => {
    const habits = [makeHabit({ id: "a", questId: undefined as unknown as null })];
    const result = computeQuestProgress("morning_ritual", habits, new Set(["a"]));
    expect(result.totalHabits).toBe(0);
  });
});

import { computeMilestoneProgress } from "./milestones";
import type { Habit, Milestone } from "@/lib/types";

function habit(id: string, currentStreak: number): Habit {
  return {
    id,
    categoryId: "health",
    name: id,
    icon: "🐾",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak,
    longestStreak: currentStreak,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("computeMilestoneProgress", () => {
  it("single_habit: progress equals that habit's current streak", () => {
    const milestone: Milestone = {
      id: "m1", name: "100 days meditating", type: "single_habit",
      habitIds: ["meditate"], targetStreak: 100, achievedAt: null,
    };
    const result = computeMilestoneProgress(milestone, { meditate: habit("meditate", 42) });
    expect(result.currentStreak).toBe(42);
    expect(result.achieved).toBe(false);
  });

  it("single_habit: achieved when streak meets the target", () => {
    const milestone: Milestone = {
      id: "m1", name: "5 days no sugar", type: "single_habit",
      habitIds: ["no_sugar"], targetStreak: 5, achievedAt: null,
    };
    const result = computeMilestoneProgress(milestone, { no_sugar: habit("no_sugar", 5) });
    expect(result.achieved).toBe(true);
  });

  it("combo: progress is the minimum streak across all linked habits", () => {
    const milestone: Milestone = {
      id: "m2", name: "5 days gym + no sugar", type: "combo",
      habitIds: ["gym", "no_sugar"], targetStreak: 5, achievedAt: null,
    };
    const result = computeMilestoneProgress(milestone, {
      gym: habit("gym", 7),
      no_sugar: habit("no_sugar", 3),
    });
    expect(result.currentStreak).toBe(3);
    expect(result.achieved).toBe(false);
  });

  it("overall: progress is the minimum streak across every provided habit", () => {
    const milestone: Milestone = {
      id: "m3", name: "30 days hitting everything", type: "overall",
      habitIds: [], targetStreak: 30, achievedAt: null,
    };
    const result = computeMilestoneProgress(milestone, {
      a: habit("a", 30),
      b: habit("b", 31),
      c: habit("c", 30),
    });
    expect(result.currentStreak).toBe(30);
    expect(result.achieved).toBe(true);
  });

  it("overall: 0 progress when there are no habits yet", () => {
    const milestone: Milestone = {
      id: "m4", name: "30 days hitting everything", type: "overall",
      habitIds: [], targetStreak: 30, achievedAt: null,
    };
    const result = computeMilestoneProgress(milestone, {});
    expect(result.currentStreak).toBe(0);
    expect(result.achieved).toBe(false);
  });
});

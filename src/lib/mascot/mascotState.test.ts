import { stageForLevel, moodForHabits, neglectedCategory } from "./mascotState";
import type { Habit } from "@/lib/types";

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: "h1",
    categoryId: "health",
    name: "Test habit",
    icon: "🐾",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("stageForLevel", () => {
  it("returns cub below level 4", () => {
    expect(stageForLevel(1)).toBe("cub");
    expect(stageForLevel(3)).toBe("cub");
  });

  it("returns young_lion from level 4 to 7", () => {
    expect(stageForLevel(4)).toBe("young_lion");
    expect(stageForLevel(7)).toBe("young_lion");
  });

  it("returns maned_adult at level 8 and above", () => {
    expect(stageForLevel(8)).toBe("maned_adult");
    expect(stageForLevel(20)).toBe("maned_adult");
  });
});

describe("moodForHabits", () => {
  it("returns content when there are no habits yet", () => {
    expect(moodForHabits([])).toBe("content");
  });

  it("returns energetic when most habits have an active streak", () => {
    const habits = [
      makeHabit({ id: "a", currentStreak: 3 }),
      makeHabit({ id: "b", currentStreak: 1 }),
      makeHabit({ id: "c", currentStreak: 2 }),
      makeHabit({ id: "d", currentStreak: 0 }),
    ];
    expect(moodForHabits(habits)).toBe("energetic");
  });

  it("returns sleepy when most habits have no active streak", () => {
    const habits = [
      makeHabit({ id: "a", currentStreak: 0 }),
      makeHabit({ id: "b", currentStreak: 0 }),
      makeHabit({ id: "c", currentStreak: 1 }),
    ];
    expect(moodForHabits(habits)).toBe("sleepy");
  });

  it("returns content for a middling active fraction", () => {
    const habits = [
      makeHabit({ id: "a", currentStreak: 1 }),
      makeHabit({ id: "b", currentStreak: 0 }),
    ];
    expect(moodForHabits(habits)).toBe("content");
  });
});

describe("neglectedCategory", () => {
  it("returns null when there are no habits", () => {
    expect(neglectedCategory([])).toBeNull();
  });

  it("returns the category with the lowest total current streak among categories that have habits", () => {
    const habits = [
      makeHabit({ id: "a", categoryId: "health", currentStreak: 10 }),
      makeHabit({ id: "b", categoryId: "learning", currentStreak: 1 }),
      makeHabit({ id: "c", categoryId: "learning", currentStreak: 0 }),
    ];
    expect(neglectedCategory(habits)).toBe("learning");
  });
});

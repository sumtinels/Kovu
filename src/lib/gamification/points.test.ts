import { applyCheckInPoints, levelForPoints } from "./points";
import type { UserProgress } from "@/lib/types";

function emptyProgress(): UserProgress {
  return {
    totalPoints: 0,
    overallLevel: 1,
    pointsByCategory: {
      health: 0, learning: 0, workflow: 0, hygiene: 0, mental_health: 0,
      spirituality: 0, relationships: 0, career_outreach: 0, projects: 0,
    },
    levelByCategory: {
      health: 1, learning: 1, workflow: 1, hygiene: 1, mental_health: 1,
      spirituality: 1, relationships: 1, career_outreach: 1, projects: 1,
    },
    streakFreezes: 0,
  };
}

describe("levelForPoints", () => {
  it("starts at level 1 with 0 points", () => {
    expect(levelForPoints(0)).toBe(1);
  });

  it("levels up every 100 points", () => {
    expect(levelForPoints(99)).toBe(1);
    expect(levelForPoints(100)).toBe(2);
    expect(levelForPoints(250)).toBe(3);
  });
});

describe("applyCheckInPoints", () => {
  it("adds points to the total and the specific category", () => {
    const result = applyCheckInPoints(emptyProgress(), "health", 5);
    expect(result.totalPoints).toBe(5);
    expect(result.pointsByCategory.health).toBe(5);
    expect(result.pointsByCategory.learning).toBe(0);
  });

  it("recomputes overall and category level after adding points", () => {
    const progress = emptyProgress();
    progress.totalPoints = 95;
    progress.pointsByCategory.health = 95;
    const result = applyCheckInPoints(progress, "health", 10);
    expect(result.totalPoints).toBe(105);
    expect(result.overallLevel).toBe(2);
    expect(result.levelByCategory.health).toBe(2);
    expect(result.levelByCategory.learning).toBe(1);
  });

  it("does not mutate the input progress object", () => {
    const progress = emptyProgress();
    applyCheckInPoints(progress, "health", 5);
    expect(progress.totalPoints).toBe(0);
  });
});

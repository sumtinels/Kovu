import {
  DIFFICULTY_BASE_POINTS,
  computeBonusPoints,
  deadlineBonusPoints,
  isBonusExpired,
} from "./bonusTasks";
import type { TaskItem } from "@/lib/types";

function bonusTask(overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id: "t1",
    categoryId: "projects",
    name: "Finish the mix",
    done: false,
    createdAt: "2026-07-20T00:00:00.000Z",
    bonus: true,
    difficulty: "medium",
    deadline: "2026-07-25T00:00:00.000Z",
    bonusPoints: 40,
    bonusPointsAwarded: false,
    ...overrides,
  };
}

describe("deadlineBonusPoints", () => {
  it("awards 0 bonus for a deadline at creation time", () => {
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-07-20T00:00:00.000Z")).toBe(0);
  });

  it("scales at 5 points per full day until the deadline", () => {
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-07-21T00:00:00.000Z")).toBe(5);
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-07-23T00:00:00.000Z")).toBe(15);
  });

  it("caps at 40 bonus points for long deadlines", () => {
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-08-20T00:00:00.000Z")).toBe(40);
  });
});

describe("computeBonusPoints", () => {
  it("sums the difficulty base and the deadline bonus", () => {
    // small (10) + 1 day (5) = 15
    expect(computeBonusPoints("small", "2026-07-20T00:00:00.000Z", "2026-07-21T00:00:00.000Z")).toBe(15);
    // large (50) + capped 10 days (40) = 90
    expect(computeBonusPoints("large", "2026-07-20T00:00:00.000Z", "2026-08-20T00:00:00.000Z")).toBe(90);
  });

  it("matches DIFFICULTY_BASE_POINTS for a same-instant deadline", () => {
    expect(computeBonusPoints("medium", "2026-07-20T00:00:00.000Z", "2026-07-20T00:00:00.000Z")).toBe(
      DIFFICULTY_BASE_POINTS.medium
    );
  });
});

describe("isBonusExpired", () => {
  it("is false before the deadline", () => {
    const task = bonusTask({ deadline: "2026-07-25T00:00:00.000Z" });
    expect(isBonusExpired(task, "2026-07-24T23:59:59.000Z")).toBe(false);
  });

  it("is true after the deadline when not done", () => {
    const task = bonusTask({ deadline: "2026-07-25T00:00:00.000Z", done: false });
    expect(isBonusExpired(task, "2026-07-26T00:00:00.000Z")).toBe(true);
  });

  it("is false after the deadline when already done", () => {
    const task = bonusTask({ deadline: "2026-07-25T00:00:00.000Z", done: true });
    expect(isBonusExpired(task, "2026-07-26T00:00:00.000Z")).toBe(false);
  });

  it("is false for a non-bonus task regardless of dates", () => {
    const task = bonusTask({ bonus: false, deadline: null });
    expect(isBonusExpired(task, "2026-07-26T00:00:00.000Z")).toBe(false);
  });
});

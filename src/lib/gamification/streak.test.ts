import { computeStreakUpdate } from "./streak";
import type { HabitCheckIn } from "@/lib/types";

function checkIn(date: string, completed = true): HabitCheckIn {
  return { id: date, habitId: "h1", date, completed };
}

describe("computeStreakUpdate", () => {
  it("counts a fresh consecutive streak ending today", () => {
    const checkIns = [checkIn("2026-07-21"), checkIn("2026-07-22"), checkIn("2026-07-23")];
    const result = computeStreakUpdate({ checkIns, today: "2026-07-23", availableFreezes: 0 });
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
    expect(result.freezeConsumed).toBe(false);
  });

  it("resets to 0 when the most recent check-in is more than 1 day before today and no freeze is available", () => {
    const checkIns = [checkIn("2026-07-20"), checkIn("2026-07-21")];
    const result = computeStreakUpdate({ checkIns, today: "2026-07-23", availableFreezes: 0 });
    expect(result.currentStreak).toBe(0);
    expect(result.freezeConsumed).toBe(false);
  });

  it("consumes a freeze to bridge exactly one missed day, preserving the streak", () => {
    // checked in 7/21, missed 7/22, today is 7/23
    const checkIns = [checkIn("2026-07-19"), checkIn("2026-07-20"), checkIn("2026-07-21")];
    const result = computeStreakUpdate({ checkIns, today: "2026-07-23", availableFreezes: 1 });
    expect(result.currentStreak).toBe(3);
    expect(result.freezeConsumed).toBe(true);
    expect(result.freezesRemaining).toBe(0);
  });

  it("does not consume a freeze when the gap is more than one missed day", () => {
    const checkIns = [checkIn("2026-07-15")];
    const result = computeStreakUpdate({ checkIns, today: "2026-07-23", availableFreezes: 2 });
    expect(result.currentStreak).toBe(0);
    expect(result.freezeConsumed).toBe(false);
    expect(result.freezesRemaining).toBe(2);
  });

  it("ignores incomplete check-ins when computing the streak", () => {
    const checkIns = [checkIn("2026-07-22"), checkIn("2026-07-23", false)];
    const result = computeStreakUpdate({ checkIns, today: "2026-07-23", availableFreezes: 0 });
    expect(result.currentStreak).toBe(1);
  });

  it("tracks the longest streak even after a later reset", () => {
    const checkIns = [
      checkIn("2026-07-01"),
      checkIn("2026-07-02"),
      checkIn("2026-07-03"),
      checkIn("2026-07-04"),
      checkIn("2026-07-04"), // duplicate ignored
    ];
    const result = computeStreakUpdate({ checkIns, today: "2026-07-04", availableFreezes: 0 });
    expect(result.longestStreak).toBe(4);
  });
});

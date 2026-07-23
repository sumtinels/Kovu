import type { HabitCheckIn } from "@/lib/types";

export interface StreakInput {
  checkIns: HabitCheckIn[];
  today: string;
  availableFreezes: number;
}

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
  freezeConsumed: boolean;
  freezesRemaining: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function toUtcDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function daysBetween(a: string, b: string): number {
  return Math.round((toUtcDate(b).getTime() - toUtcDate(a).getTime()) / DAY_MS);
}

export function computeStreakUpdate({ checkIns, today, availableFreezes }: StreakInput): StreakResult {
  const completedDates = Array.from(
    new Set(checkIns.filter((c) => c.completed).map((c) => c.date))
  ).sort();

  if (completedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, freezeConsumed: false, freezesRemaining: availableFreezes };
  }

  // Longest streak: walk all completed dates in order, counting consecutive runs.
  let longestStreak = 1;
  let runLength = 1;
  for (let i = 1; i < completedDates.length; i++) {
    const gap = daysBetween(completedDates[i - 1], completedDates[i]);
    runLength = gap === 1 ? runLength + 1 : 1;
    longestStreak = Math.max(longestStreak, runLength);
  }

  // Current streak: walk backward from `today`.
  const mostRecent = completedDates[completedDates.length - 1];
  const gapFromToday = daysBetween(mostRecent, today);

  let freezeConsumed = false;
  let freezesRemaining = availableFreezes;

  if (gapFromToday === 0 || gapFromToday === 1) {
    // Checked in today, or checked in yesterday and today isn't over yet — streak stands as-is.
  } else if (gapFromToday === 2 && availableFreezes > 0) {
    // Exactly one missed day between mostRecent and today — bridge it with a freeze.
    freezeConsumed = true;
    freezesRemaining = availableFreezes - 1;
  } else {
    return { currentStreak: 0, longestStreak, freezeConsumed: false, freezesRemaining: availableFreezes };
  }

  // Count the consecutive run ending at `mostRecent`.
  let currentStreak = 1;
  for (let i = completedDates.length - 1; i > 0; i--) {
    const gap = daysBetween(completedDates[i - 1], completedDates[i]);
    if (gap === 1) {
      currentStreak++;
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak: Math.max(longestStreak, currentStreak), freezeConsumed, freezesRemaining };
}

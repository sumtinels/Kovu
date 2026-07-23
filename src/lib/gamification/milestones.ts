import type { Habit, Milestone } from "@/lib/types";

export interface MilestoneProgress {
  currentStreak: number;
  targetStreak: number;
  achieved: boolean;
}

export function computeMilestoneProgress(
  milestone: Milestone,
  habitsById: Record<string, Habit>
): MilestoneProgress {
  let relevantStreaks: number[];

  if (milestone.type === "overall") {
    relevantStreaks = Object.values(habitsById).map((h) => h.currentStreak);
  } else {
    relevantStreaks = milestone.habitIds.map((id) => habitsById[id]?.currentStreak ?? 0);
  }

  const currentStreak = relevantStreaks.length === 0 ? 0 : Math.min(...relevantStreaks);

  return {
    currentStreak,
    targetStreak: milestone.targetStreak,
    achieved: currentStreak >= milestone.targetStreak,
  };
}

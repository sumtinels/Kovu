import type { CategoryId, UserProgress } from "@/lib/types";

const POINTS_PER_LEVEL = 100;

export function levelForPoints(points: number): number {
  return Math.floor(points / POINTS_PER_LEVEL) + 1;
}

export function applyCheckInPoints(
  progress: UserProgress,
  categoryId: CategoryId,
  pointValue: number
): UserProgress {
  const totalPoints = progress.totalPoints + pointValue;
  const categoryPoints = progress.pointsByCategory[categoryId] + pointValue;

  return {
    ...progress,
    totalPoints,
    overallLevel: levelForPoints(totalPoints),
    pointsByCategory: { ...progress.pointsByCategory, [categoryId]: categoryPoints },
    levelByCategory: {
      ...progress.levelByCategory,
      [categoryId]: levelForPoints(categoryPoints),
    },
  };
}

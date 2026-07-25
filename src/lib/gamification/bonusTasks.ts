import type { TaskItem } from "@/lib/types";

export type BonusDifficulty = "small" | "medium" | "large";

export const DIFFICULTY_BASE_POINTS: Record<BonusDifficulty, number> = {
  small: 10,
  medium: 25,
  large: 50,
};

const DAY_MS = 24 * 60 * 60 * 1000;
const POINTS_PER_DAY = 5;
const MAX_DEADLINE_BONUS_POINTS = 40;

export function deadlineBonusPoints(createdAt: string, deadline: string): number {
  const daysUntilDeadline =
    (new Date(deadline).getTime() - new Date(createdAt).getTime()) / DAY_MS;
  const raw = Math.floor(Math.max(0, daysUntilDeadline) * POINTS_PER_DAY);
  return Math.min(raw, MAX_DEADLINE_BONUS_POINTS);
}

export function computeBonusPoints(
  difficulty: BonusDifficulty,
  createdAt: string,
  deadline: string
): number {
  return DIFFICULTY_BASE_POINTS[difficulty] + deadlineBonusPoints(createdAt, deadline);
}

export function isBonusExpired(task: TaskItem, now: string): boolean {
  return Boolean(task.bonus) && !task.done && task.deadline != null && now > task.deadline;
}

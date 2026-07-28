import type { CategoryId, Habit } from "@/lib/types";
import { CATEGORY_SEED } from "@/lib/seed/categories";

export type MascotStage = "cub" | "young_lion" | "maned_adult";
export type MascotMood = "energetic" | "content" | "sleepy";

export function stageForLevel(overallLevel: number): MascotStage {
  if (overallLevel >= 8) return "maned_adult";
  if (overallLevel >= 4) return "young_lion";
  return "cub";
}

export function moodForHabits(habits: Habit[]): MascotMood {
  if (habits.length === 0) return "content";
  const activeFraction = habits.filter((h) => h.currentStreak > 0).length / habits.length;
  if (activeFraction >= 0.75) return "energetic";
  if (activeFraction >= 0.35) return "content";
  return "sleepy";
}

export function neglectedCategory(habits: Habit[]): CategoryId | null {
  if (habits.length === 0) return null;

  const streakByCategory = new Map<CategoryId, number>();
  const categoriesWithHabits = new Set<CategoryId>();

  for (const habit of habits) {
    categoriesWithHabits.add(habit.categoryId);
    streakByCategory.set(habit.categoryId, (streakByCategory.get(habit.categoryId) ?? 0) + habit.currentStreak);
  }

  let neglected: CategoryId | null = null;
  let lowest = Infinity;
  for (const category of CATEGORY_SEED) {
    if (!categoriesWithHabits.has(category.id)) continue;
    const total = streakByCategory.get(category.id) ?? 0;
    if (total < lowest) {
      lowest = total;
      neglected = category.id;
    }
  }
  return neglected;
}

import type { Habit } from "@/lib/types";

export const BOOST_MULTIPLIER = 2;

export function pickBoostedHabit(habits: Habit[], random: () => number = Math.random): string {
  if (habits.length === 0) {
    throw new Error("Cannot pick a boosted habit from an empty list");
  }

  const weights = habits.map((h) => 1 / (h.currentStreak + 1));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  let roll = random() * totalWeight;
  for (let i = 0; i < habits.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return habits[i].id;
  }
  return habits[habits.length - 1].id;
}

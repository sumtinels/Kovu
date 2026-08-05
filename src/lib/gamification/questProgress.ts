import type { Habit, QuestId } from "@/lib/types";

export interface QuestProgress {
  checkedInCount: number;
  totalHabits: number;
  ratio: number;
}

export function computeQuestProgress(
  questId: QuestId,
  habits: Habit[],
  checkedInTodayIds: Set<string>
): QuestProgress {
  const questHabits = habits.filter((h) => h.questId === questId);
  const totalHabits = questHabits.length;
  const checkedInCount = questHabits.filter((h) => checkedInTodayIds.has(h.id)).length;
  const ratio = totalHabits === 0 ? 0 : checkedInCount / totalHabits;
  return { checkedInCount, totalHabits, ratio };
}

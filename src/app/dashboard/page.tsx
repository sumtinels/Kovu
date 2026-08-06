"use client";

import { useState } from "react";
import { useTodayHabits } from "@/hooks/useTodayHabits";
import { QuestCard } from "@/components/QuestCard";
import { QUEST_SEED } from "@/lib/seed/quests";
import { computeQuestProgress } from "@/lib/gamification/questProgress";

export default function DashboardPage() {
  const { habits, checkedInTodayIds, handleCheckIn, handleCheckOut } = useTodayHabits();
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-4 pb-24">
      <div className="pixel-font">
        <p className="text-xs opacity-70">TODAY</p>
        <h1 className="text-2xl uppercase">Quests</h1>
      </div>
      {QUEST_SEED.map((quest) => {
        const questHabits = habits.filter((h) => h.questId === quest.id);
        const progress = computeQuestProgress(quest.id, habits, checkedInTodayIds);
        return (
          <QuestCard
            key={quest.id}
            quest={quest}
            habits={questHabits}
            progress={progress}
            expanded={expandedQuestId === quest.id}
            onToggle={() => setExpandedQuestId((prev) => (prev === quest.id ? null : quest.id))}
            checkedInTodayIds={checkedInTodayIds}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
          />
        );
      })}
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { performCheckIn, performCheckOut } from "@/lib/firestore/checkInFlow";
import { getCurrentAppDate } from "@/lib/appDate";
import { QuestCard } from "@/components/QuestCard";
import { QUEST_SEED } from "@/lib/seed/quests";
import { computeQuestProgress } from "@/lib/gamification/questProgress";
import type { Habit, HabitCheckIn } from "@/lib/types";

export default function DashboardPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkedInTodayIds, setCheckedInTodayIds] = useState<Set<string>>(new Set());
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null);

  async function reload() {
    const db = getFirestoreClient();
    const today = getCurrentAppDate();
    const [habitsSnap, checkInsSnap] = await Promise.all([
      getDocs(collection(db, "habits")),
      getDocs(query(collection(db, "checkIns"), where("date", "==", today))),
    ]);
    flushSync(() => {
      setHabits(habitsSnap.docs.map((d) => d.data() as Habit));
      setCheckedInTodayIds(
        new Set(checkInsSnap.docs.map((d) => (d.data() as HabitCheckIn).habitId))
      );
    });
  }

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      await reload();
    })();
  }, []);

  async function handleCheckIn(habitId: string) {
    if (checkedInTodayIds.has(habitId)) return;
    setCheckedInTodayIds((prev) => new Set(prev).add(habitId));
    try {
      await performCheckIn(habitId, getCurrentAppDate());
    } finally {
      await reload();
    }
  }

  async function handleCheckOut(habitId: string) {
    if (!checkedInTodayIds.has(habitId)) return;
    setCheckedInTodayIds((prev) => {
      const next = new Set(prev);
      next.delete(habitId);
      return next;
    });
    try {
      await performCheckOut(habitId, getCurrentAppDate());
    } finally {
      await reload();
    }
  }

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

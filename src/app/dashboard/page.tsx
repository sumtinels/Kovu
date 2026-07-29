"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import { MilestonePath } from "@/components/MilestonePath";
import { PointsTrendChart, type DailyPoints } from "@/components/PointsTrendChart";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { computeMilestoneProgress } from "@/lib/gamification/milestones";
import { neglectedCategory, stageForLevel, moodForHabits } from "@/lib/mascot/mascotState";
import type { Habit, HabitCheckIn, Milestone, UserProgress } from "@/lib/types";

export default function DashboardPage() {
  const [checkIns, setCheckIns] = useState<HabitCheckIn[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [habitsById, setHabitsById] = useState<Record<string, Habit>>({});
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);

  useEffect(() => {
    async function load() {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const [checkInsSnap, milestonesSnap, habitsSnap, fetchedProgress] = await Promise.all([
        getDocs(collection(db, "checkIns")),
        getDocs(collection(db, "milestones")),
        getDocs(collection(db, "habits")),
        getUserProgress(),
      ]);

      setCheckIns(checkInsSnap.docs.map((d) => d.data() as HabitCheckIn));
      setMilestones(milestonesSnap.docs.map((d) => d.data() as Milestone));

      const byId: Record<string, Habit> = {};
      habitsSnap.docs.forEach((d) => {
        const habit = d.data() as Habit;
        byId[habit.id] = habit;
      });
      setHabitsById(byId);
      setUserProgress(fetchedProgress);
    }
    load();
  }, []);

  const pointsByDate: Record<string, number> = {};
  checkIns
    .filter((c) => c.completed)
    .forEach((c) => {
      const habit = habitsById[c.habitId];
      if (!habit) return;
      pointsByDate[c.date] = (pointsByDate[c.date] ?? 0) + habit.pointValue;
    });
  const trendData: DailyPoints[] = Object.entries(pointsByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, points]) => ({ date, points }));

  const habitsList = Object.values(habitsById);
  const neglected = neglectedCategory(habitsList);
  const stage = userProgress ? stageForLevel(userProgress.overallLevel) : "cub";
  const mood = moodForHabits(habitsList);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8 pb-24">
      <section className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MascotCompanion stage={stage} mood={mood} size={48} neglectedCategory={neglected} />
          <span className="text-sm text-gray-500">Kovu is watching your progress</span>
        </div>
        <Link href="/tasks" className="pixel-font text-xs underline whitespace-nowrap">
          One-off tasks →
        </Link>
      </section>

      <section>
        <h2 className="pixel-font text-sm uppercase mb-3">Milestones</h2>
        {milestones.map((m) => {
          const progress = computeMilestoneProgress(m, habitsById);
          return (
            <MilestonePath
              key={m.id}
              name={m.name}
              currentStreak={progress.currentStreak}
              targetStreak={progress.targetStreak}
            />
          );
        })}
      </section>

      <section>
        <h2 className="pixel-font text-sm uppercase mb-3">Points over time</h2>
        <PointsTrendChart data={trendData} />
      </section>
    </main>
  );
}

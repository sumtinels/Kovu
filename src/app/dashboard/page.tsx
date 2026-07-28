"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { HeatmapGrid } from "@/components/HeatmapGrid";
import { MilestonePath } from "@/components/MilestonePath";
import { PointsTrendChart, type DailyPoints } from "@/components/PointsTrendChart";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { computeMilestoneProgress } from "@/lib/gamification/milestones";
import { neglectedCategory } from "@/lib/mascot/mascotState";
import type { Habit, HabitCheckIn, Milestone } from "@/lib/types";

export default function DashboardPage() {
  const [checkIns, setCheckIns] = useState<HabitCheckIn[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [habitsById, setHabitsById] = useState<Record<string, Habit>>({});

  useEffect(() => {
    async function load() {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const [checkInsSnap, milestonesSnap, habitsSnap] = await Promise.all([
        getDocs(collection(db, "checkIns")),
        getDocs(collection(db, "milestones")),
        getDocs(collection(db, "habits")),
      ]);

      setCheckIns(checkInsSnap.docs.map((d) => d.data() as HabitCheckIn));
      setMilestones(milestonesSnap.docs.map((d) => d.data() as Milestone));

      const byId: Record<string, Habit> = {};
      habitsSnap.docs.forEach((d) => {
        const habit = d.data() as Habit;
        byId[habit.id] = habit;
      });
      setHabitsById(byId);
    }
    load();
  }, []);

  const today = new Date();
  const yearAgo = new Date();
  yearAgo.setFullYear(today.getFullYear() - 1);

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

  const neglected = neglectedCategory(Object.values(habitsById));

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8">
      <section className="flex items-center gap-3">
        <MascotCompanion stage="cub" mood="content" size={48} neglectedCategory={neglected} />
        <span className="text-sm text-gray-500">Kovu is watching your progress</span>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Consistency</h2>
        <p className="text-sm text-gray-500 mb-2">Habit check-ins per day, past 12 months</p>
        <HeatmapGrid checkIns={checkIns} startDate={yearAgo} endDate={today} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Milestones</h2>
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
        <h2 className="text-lg font-semibold mb-2">Points over time</h2>
        <PointsTrendChart data={trendData} />
      </section>
    </main>
  );
}

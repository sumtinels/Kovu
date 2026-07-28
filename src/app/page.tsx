"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { StreakCalendar } from "@/components/StreakCalendar";
import { HabitList } from "@/components/HabitList";
import { TaskList } from "@/components/TaskList";
import { neglectedCategory } from "@/lib/mascot/mascotState";
import type { Habit } from "@/lib/types";

export default function Home() {
  const [habits, setHabits] = useState<Habit[]>([]);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const habitsSnap = await getDocs(collection(db, "habits"));
      setHabits(habitsSnap.docs.map((d) => d.data() as Habit));
    })();
  }, []);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8">
      <section className="flex flex-col items-center">
        <MascotCompanion stage="cub" mood="content" size={192} neglectedCategory={neglectedCategory(habits)} />
      </section>
      <section>
        <h2 className="text-lg font-semibold mb-2">Consistency</h2>
        <StreakCalendar />
      </section>
      <section>
        <h1 className="text-2xl font-semibold mb-4">Today&apos;s habits</h1>
        <HabitList />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-4">One-off tasks</h2>
        <TaskList />
      </section>
    </main>
  );
}

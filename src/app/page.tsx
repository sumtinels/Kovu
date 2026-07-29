"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { HabitList } from "@/components/HabitList";
import { neglectedCategory, stageForLevel, moodForHabits } from "@/lib/mascot/mascotState";
import type { Habit, UserProgress } from "@/lib/types";

export default function Home() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [progress, setProgress] = useState<UserProgress | null>(null);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const habitsSnap = await getDocs(collection(db, "habits"));
      setHabits(habitsSnap.docs.map((d) => d.data() as Habit));
      setProgress(await getUserProgress());
    })();
  }, []);

  const stage = progress ? stageForLevel(progress.overallLevel) : "cub";
  const mood = moodForHabits(habits);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8 pb-24">
      <section className="flex flex-col items-center gap-2">
        <MascotCompanion stage={stage} mood={mood} size={192} neglectedCategory={neglectedCategory(habits)} />
        <Link href="/kovu" className="pixel-font text-xs underline">
          View Kovu →
        </Link>
      </section>
      <section>
        <h1 className="text-2xl font-semibold mb-4">Today&apos;s habits</h1>
        <HabitList />
      </section>
    </main>
  );
}

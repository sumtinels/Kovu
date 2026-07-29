"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { neglectedCategory, stageForLevel, moodForHabits } from "@/lib/mascot/mascotState";
import type { Habit, UserProgress } from "@/lib/types";

const QUICK_LINKS = [
  { href: "/habits", label: "Today's Habits", glyph: "🐾" },
  { href: "/tasks", label: "One-off Tasks", glyph: "✓" },
  { href: "/kovu", label: "View Kovu", glyph: "🦁" },
];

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
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col items-center gap-8 pb-24">
      <section className="flex flex-col items-center gap-3 mt-6">
        <MascotCompanion stage={stage} mood={mood} size={192} neglectedCategory={neglectedCategory(habits)} />
        <p className="pixel-font text-sm text-center">Welcome back</p>
        {progress && (
          <p data-testid="home-progress-summary" className="pixel-font text-xs text-center opacity-80">
            Level {progress.overallLevel} · {progress.totalPoints} pts
          </p>
        )}
      </section>

      <section className="w-full flex flex-col gap-3">
        {QUICK_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="pixel-card pixel-border-sm flex items-center gap-3 no-underline"
          >
            <span aria-hidden="true" className="text-xl">
              {link.glyph}
            </span>
            <span className="pixel-font text-xs">{link.label}</span>
          </Link>
        ))}
      </section>
    </main>
  );
}

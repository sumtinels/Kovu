"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { performCheckIn, performCheckOut } from "@/lib/firestore/checkInFlow";
import { getCurrentAppDate } from "@/lib/appDate";
import { HabitCard } from "./HabitCard";
import type { Habit, HabitCheckIn } from "@/lib/types";

export function HabitList() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkedInTodayIds, setCheckedInTodayIds] = useState<Set<string>>(new Set());

  async function reload() {
    const db = getFirestoreClient();
    const today = getCurrentAppDate();
    const [habitsSnap, checkInsSnap] = await Promise.all([
      getDocs(collection(db, "habits")),
      getDocs(query(collection(db, "checkIns"), where("date", "==", today))),
    ]);
    setHabits(habitsSnap.docs.map((d) => d.data() as Habit));
    setCheckedInTodayIds(
      new Set(checkInsSnap.docs.map((d) => (d.data() as HabitCheckIn).habitId))
    );
  }

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      await reload();
    })();
  }, []);

  async function handleCheckIn(habitId: string) {
    // Defensive UI guard — the backend's checkInHabit idempotency check is
    // the real protection, but avoid firing an unnecessary no-op call too.
    if (checkedInTodayIds.has(habitId)) return;
    await performCheckIn(habitId, getCurrentAppDate());
    await reload();
  }

  async function handleCheckOut(habitId: string) {
    if (!checkedInTodayIds.has(habitId)) return;
    await performCheckOut(habitId, getCurrentAppDate());
    await reload();
  }

  return (
    <div className="flex flex-col gap-3">
      {habits.map((habit) => (
        <HabitCard
          key={habit.id}
          habit={habit}
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
          checkedInToday={checkedInTodayIds.has(habit.id)}
        />
      ))}
    </div>
  );
}

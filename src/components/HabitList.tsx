"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { performCheckIn } from "@/lib/firestore/checkInFlow";
import { HabitCard } from "./HabitCard";
import type { Habit } from "@/lib/types";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function HabitList() {
  const [habits, setHabits] = useState<Habit[]>([]);

  async function reload() {
    const db = getFirestoreClient();
    const snap = await getDocs(collection(db, "habits"));
    setHabits(snap.docs.map((d) => d.data() as Habit));
  }

  useEffect(() => {
    (async () => {
      await reload();
    })();
  }, []);

  async function handleCheckIn(habitId: string) {
    await performCheckIn(habitId, todayIsoDate());
    await reload();
  }

  return (
    <div className="flex flex-col gap-3">
      {habits.map((habit) => (
        <HabitCard key={habit.id} habit={habit} onCheckIn={handleCheckIn} />
      ))}
    </div>
  );
}

"use client";

import { useTodayHabits } from "@/hooks/useTodayHabits";
import { createHabit, type CreateHabitInput } from "@/lib/firestore/habits";
import { AddHabitForm } from "./AddHabitForm";
import { HabitCard } from "./HabitCard";

export function HabitList() {
  const { habits, checkedInTodayIds, reload, handleCheckIn, handleCheckOut } = useTodayHabits();

  async function handleCreateHabit(input: CreateHabitInput) {
    await createHabit(input);
    await reload();
  }

  return (
    <div className="flex flex-col gap-4">
      <AddHabitForm onSubmit={handleCreateHabit} />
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
    </div>
  );
}

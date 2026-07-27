"use client";

import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { StreakCalendar } from "@/components/StreakCalendar";
import { HabitList } from "@/components/HabitList";
import { TaskList } from "@/components/TaskList";

export default function Home() {
  return (
    <main className="max-w-2xl mx-auto p-6 flex flex-col gap-8">
      <section className="flex flex-col items-center">
        <MascotCompanion stage="cub" mood="content" size={192} />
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

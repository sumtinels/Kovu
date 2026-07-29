import { HabitList } from "@/components/HabitList";

export default function HabitsPage() {
  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8 pb-24">
      <h1 className="text-2xl font-semibold">Today&apos;s habits</h1>
      <HabitList />
    </main>
  );
}

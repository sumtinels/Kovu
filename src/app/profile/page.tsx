import { StreakCalendar } from "@/components/StreakCalendar";

export default function ProfilePage() {
  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-6 pb-24">
      <h1 className="pixel-font text-lg uppercase">Streak</h1>
      <section className="pixel-card pixel-border">
        <h2 className="pixel-font text-xs uppercase mb-3 opacity-80">Consistency</h2>
        <StreakCalendar />
      </section>
    </main>
  );
}

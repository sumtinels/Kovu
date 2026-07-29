import { StreakCalendar } from "@/components/StreakCalendar";

export default function ProfilePage() {
  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8 pb-24">
      <section>
        <h2 className="text-lg font-semibold mb-2">Consistency</h2>
        <StreakCalendar />
      </section>
    </main>
  );
}

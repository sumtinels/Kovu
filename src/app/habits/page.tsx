import Link from "next/link";
import { HabitList } from "@/components/HabitList";

const TODAY_LABEL = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function HabitsPage() {
  return (
    <main className="relative w-full max-w-2xl mx-auto p-6 flex flex-col gap-4 pb-28">
      <div className="pixel-font">
        <p className="text-xs opacity-70">TODAY</p>
        <h1 className="text-2xl uppercase">{TODAY_LABEL}</h1>
      </div>
      <HabitList />
      <div className="pixel-card pixel-border-sm pixel-font text-xs self-end">You&apos;re doing great!</div>
      <Link
        href="/kovu"
        aria-label="View Kovu"
        className="pixel-border fixed bottom-24 right-6 flex items-center justify-center"
        style={{ width: 48, height: 48, borderRadius: 999, background: "var(--kovu-gold)", fontSize: 22 }}
      >
        🦁
      </Link>
    </main>
  );
}

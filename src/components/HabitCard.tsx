import type { Habit } from "@/lib/types";

interface HabitCardProps {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
  onCheckOut: (habitId: string) => void;
  checkedInToday?: boolean;
}

export function HabitCard({ habit, onCheckIn, onCheckOut, checkedInToday = false }: HabitCardProps) {
  return (
    <div className="border rounded-lg p-4 flex items-center justify-between">
      <div>
        <p className="font-medium">{habit.name}</p>
        <p className="text-sm text-gray-500">
          🔥 {habit.currentStreak} day streak (best: {habit.longestStreak})
        </p>
      </div>
      <button
        onClick={() => (checkedInToday ? onCheckOut(habit.id) : onCheckIn(habit.id))}
        className={
          checkedInToday
            ? "bg-gray-200 text-gray-700 rounded px-3 py-1.5 text-sm hover:bg-gray-300"
            : "bg-emerald-600 text-white rounded px-3 py-1.5 text-sm"
        }
      >
        {checkedInToday ? "Checked in ✓ (tap to undo)" : "Check in"}
      </button>
    </div>
  );
}

import type { Habit } from "@/lib/types";

interface HabitCardProps {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
  checkedInToday?: boolean;
}

export function HabitCard({ habit, onCheckIn, checkedInToday = false }: HabitCardProps) {
  return (
    <div className="border rounded-lg p-4 flex items-center justify-between">
      <div>
        <p className="font-medium">{habit.name}</p>
        <p className="text-sm text-gray-500">
          🔥 {habit.currentStreak} day streak (best: {habit.longestStreak})
        </p>
      </div>
      <button
        onClick={() => onCheckIn(habit.id)}
        disabled={checkedInToday}
        className="bg-emerald-600 text-white rounded px-3 py-1.5 text-sm disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
      >
        {checkedInToday ? "Checked in ✓" : "Check in"}
      </button>
    </div>
  );
}

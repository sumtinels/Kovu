import type { Habit } from "@/lib/types";

interface HabitCardProps {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
}

export function HabitCard({ habit, onCheckIn }: HabitCardProps) {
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
        className="bg-emerald-600 text-white rounded px-3 py-1.5 text-sm"
      >
        Check in
      </button>
    </div>
  );
}

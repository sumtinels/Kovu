import type { Habit } from "@/lib/types";
import { PawCheckButton } from "./PawCheckButton";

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
      <PawCheckButton
        checked={checkedInToday}
        pointValue={habit.pointValue}
        onCheckIn={() => onCheckIn(habit.id)}
        onCheckOut={() => onCheckOut(habit.id)}
      />
    </div>
  );
}

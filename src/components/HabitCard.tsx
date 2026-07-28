import type { Habit } from "@/lib/types";
import { PawCheckButton } from "./PawCheckButton";
import { PixelCard } from "./pixel/PixelCard";
import { StreakFlameIcon } from "./StreakFlameIcon";

interface HabitCardProps {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
  onCheckOut: (habitId: string) => void;
  checkedInToday?: boolean;
}

export function HabitCard({ habit, onCheckIn, onCheckOut, checkedInToday = false }: HabitCardProps) {
  return (
    <PixelCard className="flex items-center justify-between">
      <div>
        <p className="font-medium">{habit.name}</p>
        <p className="text-sm flex items-center gap-1.5">
          <StreakFlameIcon streak={habit.currentStreak} />
          {habit.currentStreak} day streak (best: {habit.longestStreak})
        </p>
      </div>
      <PawCheckButton
        checked={checkedInToday}
        pointValue={habit.pointValue}
        onCheckIn={() => onCheckIn(habit.id)}
        onCheckOut={() => onCheckOut(habit.id)}
      />
    </PixelCard>
  );
}

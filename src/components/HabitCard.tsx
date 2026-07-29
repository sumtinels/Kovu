import type { Habit } from "@/lib/types";
import { PawCheckButton } from "./PawCheckButton";
import { PixelCard } from "./pixel/PixelCard";
import { StreakFlameIcon } from "./StreakFlameIcon";
import { CATEGORY_COLORS } from "@/lib/design/categoryColors";
import { CATEGORY_SEED } from "@/lib/seed/categories";

interface HabitCardProps {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
  onCheckOut: (habitId: string) => void;
  checkedInToday?: boolean;
}

export function HabitCard({ habit, onCheckIn, onCheckOut, checkedInToday = false }: HabitCardProps) {
  const categoryColor = CATEGORY_COLORS[habit.categoryId];
  const categoryName = CATEGORY_SEED.find((c) => c.id === habit.categoryId)?.name ?? habit.categoryId;

  return (
    <PixelCard className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span
          data-testid="habit-icon"
          className="pixel-border-sm flex items-center justify-center shrink-0"
          style={{ width: 38, height: 38, background: categoryColor, fontSize: 18 }}
        >
          {habit.icon}
        </span>
        <div>
          <p className="font-medium">{habit.name}</p>
          <p className="text-sm flex items-center gap-1.5">
            <StreakFlameIcon streak={habit.currentStreak} />
            {habit.currentStreak} day streak (best: {habit.longestStreak})
          </p>
          <span
            data-testid="habit-category-chip"
            className="pixel-font inline-block mt-1"
            style={{ background: categoryColor, color: "#fff", fontSize: 8, padding: "2px 6px" }}
          >
            {categoryName}
          </span>
        </div>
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

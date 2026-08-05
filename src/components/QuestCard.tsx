import type { Habit, Quest } from "@/lib/types";
import type { QuestProgress } from "@/lib/gamification/questProgress";
import { PixelCard } from "./pixel/PixelCard";
import { PixelRing } from "./pixel/PixelRing";
import { HabitCard } from "./HabitCard";

interface QuestCardProps {
  quest: Quest;
  habits: Habit[];
  progress: QuestProgress;
  expanded: boolean;
  onToggle: () => void;
  checkedInTodayIds: Set<string>;
  onCheckIn: (habitId: string) => void;
  onCheckOut: (habitId: string) => void;
}

export function QuestCard({
  quest,
  habits,
  progress,
  expanded,
  onToggle,
  checkedInTodayIds,
  onCheckIn,
  onCheckOut,
}: QuestCardProps) {
  const hasHabits = progress.totalHabits > 0;

  return (
    <PixelCard className="flex flex-col gap-3">
      <button
        type="button"
        data-testid="quest-card-header"
        onClick={onToggle}
        disabled={!hasHabits}
        aria-expanded={expanded}
        className="flex items-center gap-3 w-full text-left disabled:opacity-60"
      >
        <PixelRing ratio={progress.ratio} label={`${progress.checkedInCount}/${progress.totalHabits}`} />
        <span aria-hidden="true" className="text-xl">
          {quest.glyph}
        </span>
        <span className="pixel-font text-sm uppercase">{quest.name}</span>
      </button>
      {expanded && hasHabits && (
        <div data-testid="quest-card-habits" className="flex flex-col gap-3">
          {habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onCheckIn={onCheckIn}
              onCheckOut={onCheckOut}
              checkedInToday={checkedInTodayIds.has(habit.id)}
            />
          ))}
        </div>
      )}
    </PixelCard>
  );
}

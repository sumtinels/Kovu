interface MilestoneProgressBarProps {
  name: string;
  currentStreak: number;
  targetStreak: number;
}

export function MilestoneProgressBar({ name, currentStreak, targetStreak }: MilestoneProgressBarProps) {
  const pct = Math.min(100, Math.round((currentStreak / targetStreak) * 100));

  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span>{name}</span>
        <span>
          {currentStreak} / {targetStreak}
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          data-testid="progress-bar-fill"
          className="bg-indigo-600 h-2 rounded-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

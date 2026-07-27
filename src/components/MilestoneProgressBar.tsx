const SEGMENT_COUNT = 10;

interface MilestoneProgressBarProps {
  name: string;
  currentStreak: number;
  targetStreak: number;
}

export function MilestoneProgressBar({ name, currentStreak, targetStreak }: MilestoneProgressBarProps) {
  const filledChunks = Math.min(
    SEGMENT_COUNT,
    Math.round((currentStreak / targetStreak) * SEGMENT_COUNT)
  );

  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span>{name}</span>
        <span>
          {currentStreak} / {targetStreak}
        </span>
      </div>
      <div className="pixel-progress-track">
        {Array.from({ length: SEGMENT_COUNT }, (_, i) => (
          <div
            key={i}
            data-testid="progress-chunk"
            className={`pixel-progress-chunk ${i < filledChunks ? "pixel-progress-chunk--filled" : ""}`.trim()}
          />
        ))}
      </div>
    </div>
  );
}

const TILE_COUNT = 10;
const CHECKPOINT_INTERVAL = 5;
const TILE_WIDTH_PX = 20; // 18px tile + 2px gap, matches .trail-track/.trail-tile in globals.css

interface MilestonePathProps {
  name: string;
  currentStreak: number;
  targetStreak: number;
}

function tileKind(index: number): "grass" | "checkpoint" | "flag" {
  const position = index + 1;
  if (position === TILE_COUNT) return "flag";
  if (position % CHECKPOINT_INTERVAL === 0) return "checkpoint";
  return "grass";
}

export function MilestonePath({ name, currentStreak, targetStreak }: MilestonePathProps) {
  const position = Math.min(TILE_COUNT, Math.round((currentStreak / targetStreak) * TILE_COUNT));

  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span>{name}</span>
        <span>
          {currentStreak} / {targetStreak}
        </span>
      </div>
      <div className="trail-track">
        <span
          data-testid="trail-marker"
          data-position={position}
          className="trail-marker"
          style={{ left: `${position * TILE_WIDTH_PX}px` }}
          aria-hidden="true"
        >
          🐾
        </span>
        {Array.from({ length: TILE_COUNT }, (_, i) => (
          <div key={i} data-testid="trail-tile" data-tile-kind={tileKind(i)} className="trail-tile" />
        ))}
      </div>
    </div>
  );
}

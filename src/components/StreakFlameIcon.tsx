interface Dot {
  x: number;
  y: number;
  color: string;
}

const TIER1_COLOR = "#b8863a";
const TIER2_COLOR = "#e0a548";
const TIER3_COLOR = "#f4c86b";

const TIER1_DOTS: Dot[] = [
  { x: 2, y: 1, color: TIER1_COLOR }, { x: 1, y: 3, color: TIER1_COLOR },
  { x: 2, y: 3, color: TIER1_COLOR }, { x: 3, y: 3, color: TIER1_COLOR },
  { x: 1, y: 4, color: TIER1_COLOR }, { x: 2, y: 4, color: TIER1_COLOR }, { x: 3, y: 4, color: TIER1_COLOR },
];

const TIER2_DOTS: Dot[] = TIER1_DOTS.map((d) => ({ ...d, color: TIER2_COLOR })).concat([
  { x: 2, y: 0, color: TIER2_COLOR },
  { x: 0, y: 4, color: TIER2_COLOR }, { x: 4, y: 4, color: TIER2_COLOR },
]);

const TIER3_DOTS: Dot[] = TIER2_DOTS.map((d) => ({ ...d, color: TIER3_COLOR })).concat([
  { x: 1, y: 0, color: TIER3_COLOR }, { x: 3, y: 0, color: TIER3_COLOR },
  { x: 0, y: 3, color: TIER3_COLOR }, { x: 4, y: 3, color: TIER3_COLOR },
]);

function tierForStreak(streak: number): 1 | 2 | 3 {
  if (streak >= 30) return 3;
  if (streak >= 7) return 2;
  return 1;
}

const TIER_DOTS: Record<1 | 2 | 3, Dot[]> = {
  1: TIER1_DOTS,
  2: TIER2_DOTS,
  3: TIER3_DOTS,
};

interface StreakFlameIconProps {
  streak: number;
  size?: number;
}

export function StreakFlameIcon({ streak, size = 16 }: StreakFlameIconProps) {
  const tier = tierForStreak(streak);

  return (
    <svg
      data-testid="streak-flame"
      data-tier={tier}
      role="img"
      aria-label={`${streak} day streak`}
      width={size}
      height={size}
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
    >
      {TIER_DOTS[tier].map((dot, i) => (
        <rect key={i} x={dot.x} y={dot.y} width={1} height={1} fill={dot.color} />
      ))}
    </svg>
  );
}

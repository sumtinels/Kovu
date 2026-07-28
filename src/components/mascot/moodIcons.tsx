import type { MascotMood } from "@/lib/mascot/mascotState";

interface Dot {
  x: number;
  y: number;
  color: string;
}

const SPARK = "#e0a548";
const LEAF = "#5b7b3c";
const ZZZ = "#3a2b52";

const MOOD_DOTS: Record<MascotMood, Dot[]> = {
  energetic: [
    { x: 3, y: 0, color: SPARK }, { x: 1, y: 2, color: SPARK }, { x: 5, y: 2, color: SPARK },
    { x: 3, y: 4, color: SPARK }, { x: 2, y: 5, color: SPARK }, { x: 4, y: 5, color: SPARK },
  ],
  content: [
    { x: 3, y: 1, color: LEAF }, { x: 2, y: 2, color: LEAF }, { x: 4, y: 2, color: LEAF },
    { x: 1, y: 3, color: LEAF }, { x: 5, y: 3, color: LEAF }, { x: 3, y: 4, color: LEAF },
  ],
  sleepy: [
    { x: 1, y: 4, color: ZZZ }, { x: 2, y: 4, color: ZZZ },
    { x: 3, y: 2, color: ZZZ }, { x: 4, y: 2, color: ZZZ },
    { x: 5, y: 0, color: ZZZ }, { x: 6, y: 0, color: ZZZ },
  ],
};

interface MoodIconProps {
  mood: MascotMood;
  size?: number;
}

export function MoodIcon({ mood, size = 20 }: MoodIconProps) {
  return (
    <svg
      data-testid="mood-icon"
      data-mood={mood}
      role="img"
      aria-label={`Kovu is feeling ${mood}`}
      width={size}
      height={size}
      viewBox="0 0 7 6"
      shapeRendering="crispEdges"
    >
      {MOOD_DOTS[mood].map((dot, i) => (
        <rect key={i} x={dot.x} y={dot.y} width={1} height={1} fill={dot.color} />
      ))}
    </svg>
  );
}

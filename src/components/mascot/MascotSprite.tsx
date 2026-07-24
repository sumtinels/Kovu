"use client";

import { useEffect, useState } from "react";
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import { LION_STAGE_ART } from "./lionPixelArt";

const MOOD_ANIMATION_CLASS: Record<MascotMood, string> = {
  energetic: "mascot-anim-energetic",
  content: "mascot-anim-content",
  sleepy: "mascot-anim-sleepy",
};

const BLINK_INTERVAL_MS = 2200;
const BLINK_DURATION_MS = 150;

interface MascotSpriteProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
  reacting?: boolean;
  onTap?: () => void;
}

export function MascotSprite({ stage, mood, size = 128, reacting = false, onTap }: MascotSpriteProps) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), BLINK_DURATION_MS);
    }, BLINK_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, []);

  const art = LION_STAGE_ART[stage];
  const frame = reacting ? art.cheer : blinking ? art.blink : art.base;

  return (
    <svg
      data-testid="mascot-sprite"
      data-stage={stage}
      data-mood={mood}
      role="img"
      aria-label={`Kovu the ${stage.replace("_", " ")}, feeling ${mood}`}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      onClick={onTap}
      className={MOOD_ANIMATION_CLASS[mood]}
    >
      {frame.map((dot, i) => (
        <rect key={i} x={dot.x} y={dot.y} width={1} height={1} fill={dot.color} />
      ))}
    </svg>
  );
}

"use client";

import type { CSSProperties } from "react";
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import type { SpriteSheetMeta } from "./mascotSpriteSheets";

const STAGE_EMOJI: Record<MascotStage, string> = {
  cub: "🦁",
  young_lion: "🦁",
  maned_adult: "🦁",
};

interface MascotSpriteProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
  reacting?: boolean;
  levelUpSheet?: SpriteSheetMeta;
  onTap?: () => void;
}

export function MascotSprite({ stage, mood, size = 128, reacting = false, levelUpSheet, onTap }: MascotSpriteProps) {
  const isLevelUp = Boolean(levelUpSheet);
  const popping = reacting || isLevelUp;

  const style: CSSProperties = {
    width: size,
    height: size,
    fontSize: size * (isLevelUp ? 0.7 : 0.6),
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
    cursor: onTap ? "pointer" : undefined,
  };

  return (
    <div
      data-testid="mascot-sprite"
      data-stage={stage}
      data-mood={mood}
      role="img"
      aria-label={`Kovu the ${stage.replace("_", " ")}, feeling ${mood}`}
      style={style}
      className={popping ? "mascot-pop" : undefined}
      onClick={onTap}
    >
      {STAGE_EMOJI[stage]}
    </div>
  );
}

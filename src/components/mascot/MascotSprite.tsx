"use client";

import type { CSSProperties } from "react";
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import { MASCOT_SPRITE_SHEETS, type SpriteSheetMeta } from "./mascotSpriteSheets";

interface MascotSpriteProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
  reacting?: boolean;
  levelUpSheet?: SpriteSheetMeta;
  onTap?: () => void;
}

export function MascotSprite({ stage, mood, size = 128, reacting = false, levelUpSheet, onTap }: MascotSpriteProps) {
  const sheets = MASCOT_SPRITE_SHEETS[stage][mood];
  const sheet = levelUpSheet ?? (reacting ? sheets.reaction : sheets.idle);

  const style: CSSProperties = {
    width: size,
    height: size,
    backgroundImage: `url(${sheet.src})`,
    backgroundSize: `${sheet.frameCount * 100}% 100%`,
    backgroundRepeat: "no-repeat",
    imageRendering: "pixelated",
    animation: `sprite-play ${(sheet.frameCount * sheet.stepMs) / 1000}s steps(${sheet.frameCount - 1}) ${
      reacting ? "1" : "infinite"
    }`,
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
      onClick={onTap}
    />
  );
}

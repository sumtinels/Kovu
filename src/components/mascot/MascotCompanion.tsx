"use client";

import { useState, useRef, useEffect } from "react";
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import type { CategoryId } from "@/lib/types";
import { MascotSprite } from "./MascotSprite";
import { MoodIcon } from "./moodIcons";
import { NeglectedCategoryBadge } from "./NeglectedCategoryBadge";
import { LEVEL_UP_SPRITE_SHEETS } from "./mascotSpriteSheets";

const STAGE_LABEL: Record<MascotStage, string> = {
  cub: "Cub",
  young_lion: "Young Lion",
  maned_adult: "Maned Adult",
};

const BUBBLE_VISIBLE_MS = 2000;

interface MascotCompanionProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
  justLeveledUp?: boolean;
  neglectedCategory?: CategoryId | null;
}

export function MascotCompanion({
  stage,
  mood,
  size = 128,
  justLeveledUp = false,
  neglectedCategory = null,
}: MascotCompanionProps) {
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const timeoutIdRef = useRef<number | ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutIdRef.current) {
        clearTimeout(timeoutIdRef.current);
      }
    };
  }, []);

  function handleTap() {
    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
    }

    setBubbleVisible(true);
    timeoutIdRef.current = window.setTimeout(() => {
      setBubbleVisible(false);
      timeoutIdRef.current = null;
    }, BUBBLE_VISIBLE_MS);
  }

  return (
    <div className="mascot-companion">
      {bubbleVisible && (
        <div data-testid="mascot-thought-bubble" className="mascot-thought-bubble pixel-border-sm">
          <MoodIcon mood={mood} />
        </div>
      )}
      {justLeveledUp && (
        <div data-testid="mascot-levelup-banner" className="mascot-levelup-banner pixel-border-sm">
          Kovu is now a {STAGE_LABEL[stage]}!
        </div>
      )}
      <MascotSprite
        stage={stage}
        mood={mood}
        size={size}
        reacting={justLeveledUp}
        levelUpSheet={justLeveledUp && stage !== "cub" ? LEVEL_UP_SPRITE_SHEETS[stage] : undefined}
        onTap={handleTap}
      />
      <NeglectedCategoryBadge categoryId={neglectedCategory} />
    </div>
  );
}

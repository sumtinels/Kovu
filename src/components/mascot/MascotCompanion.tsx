"use client";

import { useState, useRef, useEffect } from "react";
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import { MascotSprite } from "./MascotSprite";

const BUBBLE_ICON: Record<MascotMood, string> = {
  energetic: "✨",
  content: "🌿",
  sleepy: "💤",
};

const BUBBLE_VISIBLE_MS = 2000;

interface MascotCompanionProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
}

export function MascotCompanion({ stage, mood, size = 128 }: MascotCompanionProps) {
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const timeoutIdRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutIdRef.current) {
        clearTimeout(timeoutIdRef.current);
      }
    };
  }, []);

  function handleTap() {
    // Clear any pending timeout from a previous tap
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
          {BUBBLE_ICON[mood]}
        </div>
      )}
      <MascotSprite stage={stage} mood={mood} size={size} onTap={handleTap} />
    </div>
  );
}

import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";

export interface SpriteSheetMeta {
  src: string;
  frameCount: number;
  frameSize: number;
  stepMs: number;
}

const STAGES: MascotStage[] = ["cub", "young_lion", "maned_adult"];
const MOODS: MascotMood[] = ["energetic", "content", "sleepy"];

const IDLE_FRAME_COUNT = 4;
const REACTION_FRAME_COUNT = 4;
const FRAME_SIZE = 64;

function buildSheets(): Record<MascotStage, Record<MascotMood, { idle: SpriteSheetMeta; reaction: SpriteSheetMeta }>> {
  const result = {} as Record<MascotStage, Record<MascotMood, { idle: SpriteSheetMeta; reaction: SpriteSheetMeta }>>;
  for (const stage of STAGES) {
    result[stage] = {} as Record<MascotMood, { idle: SpriteSheetMeta; reaction: SpriteSheetMeta }>;
    for (const mood of MOODS) {
      result[stage][mood] = {
        idle: {
          src: `/sprites/kovu/${stage}/${mood}/idle.png`,
          frameCount: IDLE_FRAME_COUNT,
          frameSize: FRAME_SIZE,
          stepMs: mood === "energetic" ? 120 : mood === "content" ? 220 : 380,
        },
        reaction: {
          src: `/sprites/kovu/${stage}/${mood}/reaction.png`,
          frameCount: REACTION_FRAME_COUNT,
          frameSize: FRAME_SIZE,
          stepMs: 90,
        },
      };
    }
  }
  return result;
}

export const MASCOT_SPRITE_SHEETS = buildSheets();

export const LEVEL_UP_SPRITE_SHEETS: Record<"young_lion" | "maned_adult", SpriteSheetMeta> = {
  young_lion: {
    src: "/sprites/kovu/level-up/to-young-lion.png",
    frameCount: 6,
    frameSize: 96,
    stepMs: 140,
  },
  maned_adult: {
    src: "/sprites/kovu/level-up/to-maned-adult.png",
    frameCount: 6,
    frameSize: 96,
    stepMs: 140,
  },
};

import type { MascotStage } from "@/lib/mascot/mascotState";

export interface PixelDot {
  x: number;
  y: number;
  color: string;
}

export interface StageArt {
  base: PixelDot[];
  blink: PixelDot[];
  cheer: PixelDot[];
}

const BODY = "#e0a548";
const EAR = "#8a5020";
const EYE = "#1a1224";
const MUZZLE = "#5a2f15";
const BELLY = "#efb96e";
const MANE = "#c4652b";

const CUB_BASE: PixelDot[] = [
  { x: 5, y: 3, color: BODY }, { x: 6, y: 3, color: BODY }, { x: 7, y: 3, color: BODY },
  { x: 8, y: 3, color: BODY }, { x: 9, y: 3, color: BODY }, { x: 10, y: 3, color: BODY },
  { x: 4, y: 2, color: EAR }, { x: 11, y: 2, color: EAR },
  { x: 6, y: 5, color: EYE }, { x: 9, y: 5, color: EYE },
  { x: 7, y: 7, color: MUZZLE }, { x: 8, y: 7, color: MUZZLE },
  { x: 4, y: 8, color: BELLY }, { x: 5, y: 8, color: BELLY }, { x: 6, y: 8, color: BELLY },
  { x: 7, y: 8, color: BELLY }, { x: 8, y: 8, color: BELLY }, { x: 9, y: 8, color: BELLY },
  { x: 10, y: 8, color: BELLY }, { x: 11, y: 8, color: BELLY },
  { x: 3, y: 9, color: BODY }, { x: 4, y: 9, color: BODY }, { x: 5, y: 9, color: BODY },
  { x: 6, y: 9, color: BODY }, { x: 7, y: 9, color: BODY }, { x: 8, y: 9, color: BODY },
  { x: 9, y: 9, color: BODY }, { x: 10, y: 9, color: BODY }, { x: 11, y: 9, color: BODY },
  { x: 12, y: 9, color: BODY },
];

const CUB_BLINK: PixelDot[] = CUB_BASE.filter((d) => !(d.color === EYE)).concat([
  { x: 6, y: 5, color: BODY },
  { x: 9, y: 5, color: BODY },
]);

const CUB_CHEER: PixelDot[] = CUB_BASE.concat([
  { x: 2, y: 6, color: BODY },
  { x: 13, y: 6, color: BODY },
]);

function withMane(base: PixelDot[], ring: PixelDot[]): PixelDot[] {
  return ring.concat(base);
}

const YOUNG_LION_MANE_RING: PixelDot[] = [
  { x: 3, y: 1, color: MANE }, { x: 4, y: 1, color: MANE }, { x: 5, y: 1, color: MANE },
  { x: 10, y: 1, color: MANE }, { x: 11, y: 1, color: MANE }, { x: 12, y: 1, color: MANE },
  { x: 3, y: 2, color: MANE }, { x: 12, y: 2, color: MANE },
];

const MANED_ADULT_MANE_RING: PixelDot[] = YOUNG_LION_MANE_RING.concat([
  { x: 2, y: 1, color: MANE }, { x: 13, y: 1, color: MANE },
  { x: 2, y: 3, color: MANE }, { x: 13, y: 3, color: MANE },
  { x: 2, y: 4, color: MANE }, { x: 13, y: 4, color: MANE },
  { x: 6, y: 0, color: MANE }, { x: 7, y: 0, color: MANE }, { x: 8, y: 0, color: MANE }, { x: 9, y: 0, color: MANE },
]);

export const LION_STAGE_ART: Record<MascotStage, StageArt> = {
  cub: {
    base: CUB_BASE,
    blink: CUB_BLINK,
    cheer: CUB_CHEER,
  },
  young_lion: {
    base: withMane(CUB_BASE, YOUNG_LION_MANE_RING),
    blink: withMane(CUB_BLINK, YOUNG_LION_MANE_RING),
    cheer: withMane(CUB_CHEER, YOUNG_LION_MANE_RING),
  },
  maned_adult: {
    base: withMane(CUB_BASE, MANED_ADULT_MANE_RING),
    blink: withMane(CUB_BLINK, MANED_ADULT_MANE_RING),
    cheer: withMane(CUB_CHEER, MANED_ADULT_MANE_RING),
  },
};

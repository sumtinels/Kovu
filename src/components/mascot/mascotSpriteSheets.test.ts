import { MASCOT_SPRITE_SHEETS, LEVEL_UP_SPRITE_SHEETS } from "./mascotSpriteSheets";

const STAGES = ["cub", "young_lion", "maned_adult"] as const;
const MOODS = ["energetic", "content", "sleepy"] as const;

describe("MASCOT_SPRITE_SHEETS", () => {
  it("has an idle and reaction sheet for every stage/mood combination", () => {
    STAGES.forEach((stage) => {
      MOODS.forEach((mood) => {
        const entry = MASCOT_SPRITE_SHEETS[stage][mood];
        expect(entry.idle.src).toBe(`/sprites/kovu/${stage}/${mood}/idle.png`);
        expect(entry.idle.frameCount).toBeGreaterThanOrEqual(2);
        expect(entry.reaction.src).toBe(`/sprites/kovu/${stage}/${mood}/reaction.png`);
        expect(entry.reaction.frameCount).toBeGreaterThanOrEqual(3);
      });
    });
  });
});

describe("LEVEL_UP_SPRITE_SHEETS", () => {
  it("has a transformation sheet for each stage advance", () => {
    expect(LEVEL_UP_SPRITE_SHEETS.young_lion.src).toBe("/sprites/kovu/level-up/to-young-lion.png");
    expect(LEVEL_UP_SPRITE_SHEETS.maned_adult.src).toBe("/sprites/kovu/level-up/to-maned-adult.png");
  });
});

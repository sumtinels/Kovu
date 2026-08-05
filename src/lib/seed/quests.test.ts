import { QUEST_SEED } from "./quests";

describe("QUEST_SEED", () => {
  it("contains exactly the 7 fixed quests", () => {
    const ids = QUEST_SEED.map((q) => q.id).sort();
    expect(ids).toEqual(
      [
        "advance_career",
        "deep_work",
        "grow_brand",
        "learn",
        "morning_ritual",
        "reflect_reset",
        "train_body",
      ].sort()
    );
    expect(QUEST_SEED).toHaveLength(7);
  });

  it("is sorted by order ascending, starting at 0", () => {
    const orders = QUEST_SEED.map((q) => q.order);
    expect(orders).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("gives every quest a name and glyph", () => {
    QUEST_SEED.forEach((q) => {
      expect(q.name.length).toBeGreaterThan(0);
      expect(q.glyph.length).toBeGreaterThan(0);
    });
  });
});

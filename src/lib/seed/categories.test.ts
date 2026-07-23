import { CATEGORY_SEED } from "./categories";

describe("CATEGORY_SEED", () => {
  it("contains exactly the 9 fixed life categories", () => {
    const ids = CATEGORY_SEED.map((c) => c.id).sort();
    expect(ids).toEqual(
      [
        "career_outreach",
        "health",
        "hygiene",
        "learning",
        "mental_health",
        "projects",
        "relationships",
        "spirituality",
        "workflow",
      ].sort()
    );
    expect(CATEGORY_SEED).toHaveLength(9);
  });
});

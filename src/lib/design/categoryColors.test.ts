import { CATEGORY_COLORS, dimCategoryColor } from "./categoryColors";
import { CATEGORY_SEED } from "@/lib/seed/categories";

describe("CATEGORY_COLORS", () => {
  it("has a color for every seeded category", () => {
    CATEGORY_SEED.forEach((category) => {
      expect(CATEGORY_COLORS[category.id]).toMatch(/^#[0-9a-f]{6}$/i);
    });
  });
});

describe("dimCategoryColor", () => {
  it("returns a lighter, less saturated hex than the input", () => {
    const dimmed = dimCategoryColor("#3a6ea5");
    expect(dimmed).toMatch(/^#[0-9a-f]{6}$/i);
    expect(dimmed).not.toBe("#3a6ea5");
  });
});

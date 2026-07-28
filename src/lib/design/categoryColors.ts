import type { CategoryId } from "@/lib/types";

// Must stay in sync with the --kovu-cat-* custom properties in src/app/globals.css.
export const CATEGORY_COLORS: Record<CategoryId, string> = {
  health: "#5b7b3c",
  learning: "#3a6ea5",
  workflow: "#b8863a",
  hygiene: "#4fb3bf",
  mental_health: "#8a5fb0",
  spirituality: "#c9a227",
  relationships: "#d16b8f",
  career_outreach: "#c4652b",
  projects: "#6b8e9e",
};

function clamp255(value: number): number {
  return Math.max(0, Math.min(255, value));
}

// Blends the color 55% toward bone (#f4e8c8) so a "neglected category" tint
// reads as dim/quiet rather than an alarming full-saturation wash.
export function dimCategoryColor(hex: string): string {
  const boneR = 0xf4;
  const boneG = 0xe8;
  const boneB = 0xc8;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const blend = 0.55;
  const outR = clamp255(Math.round(r * (1 - blend) + boneR * blend));
  const outG = clamp255(Math.round(g * (1 - blend) + boneG * blend));
  const outB = clamp255(Math.round(b * (1 - blend) + boneB * blend));
  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${toHex(outR)}${toHex(outG)}${toHex(outB)}`;
}

# Kovu Duolingo-Feel Pixel Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-skin Kovu's entire UI into a cohesive SNES/Lion-King-style pixel-art design system with Duolingo-style gamification feedback, without touching data model, gamification logic, or navigation.

**Architecture:** Extend the existing `--kovu-*` CSS token system and `PixelButton`/`PixelCard`/`PixelCheckbox` primitives from `worktree-kovu-visual-mascot-redesign`. Replace the mascot's SVG dot-grid renderer with raster sprite sheets driven by CSS `steps()` animation. Add a `MilestonePath` savanna-trail component and a `CheckInBurst` feedback component. Re-theme the remaining components (`HeatmapGrid`, `PointsTrendChart`, `HabitCard`, `TaskList`, `MilestoneProgressBar`) via props/CSS only — no rewrites of their data logic.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS 4 (`@theme` tokens in `globals.css`), recharts, react-calendar-heatmap, Jest + Testing Library, TypeScript.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-25-kovu-duolingo-pixel-redesign-design.md`.
- No changes to Firestore data model, gamification point/streak logic, or check-in flow (spec "Out of scope").
- No new pages or navigation changes.
- No game-engine/canvas runtime — sprite sheets are plain CSS/DOM, `image-rendering: pixelated`, no WebGL.
- Mood is always shown through animation/icon, never as a text label (no `MOOD: CONTENT` strings).
- A missed day / low mood is always framed as "resting," never sick/sad/punitive — this applies to any copy, animation, or state name touching mood.
- All new fonts are wired via `next/font/google` (self-hosted at build time, matching the existing `Geist`/`Geist_Mono` pattern in `src/app/layout.tsx`) — never a runtime Google Fonts CDN `<link>`, to keep PWA offline support intact.
- `steps()` keyframe animation is the house motion style for all new animated UI (buttons, progress, confetti, mascot) — no eased/smooth CSS transitions on new pixel-art elements.
- Category tint/badges are informational nudges, never a full-sprite color wash and never shaming language.
- Bonus tasks, a rotating daily-boosted habit, and any rewards layer are explicitly out of scope for this plan (tracked separately).

---

## Task 1: Wire the pixel font and extend design tokens

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`
- Test: `src/app/layout.test.tsx` (new)

**Interfaces:**
- Produces: CSS custom properties `--kovu-cat-{categoryId}` (9 of them, matching `CategoryId` from `src/lib/types.ts`), `--kovu-feedback-success`, `--kovu-feedback-milestone`, `--kovu-feedback-danger`, and a working `--font-press-start-2p` variable (already referenced by `--font-pixel` in the existing `@theme inline` block but never defined until now).

- [ ] **Step 1: Write the failing test for the font variable**

```tsx
// src/app/layout.test.tsx
import { render } from "@testing-library/react";
import RootLayout from "./layout";

jest.mock("@/components/FirebaseAuthBootstrap", () => ({
  FirebaseAuthBootstrap: () => null,
}));
jest.mock("@serwist/turbopack/react", () => ({
  SerwistProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe("RootLayout", () => {
  it("applies the press-start-2p font variable class to the html element", () => {
    const { container } = render(
      <RootLayout>
        <div>content</div>
      </RootLayout>
    );
    const html = container.closest("html") ?? document.documentElement;
    expect(html.className).toMatch(/font-press-start-2p/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- layout.test.tsx`
Expected: FAIL — `html.className` does not match `/font-press-start-2p/` (the variable class isn't applied yet).

- [ ] **Step 3: Add the font and apply its variable in layout.tsx**

```tsx
// src/app/layout.tsx
import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Press_Start_2P } from "next/font/google";
import { FirebaseAuthBootstrap } from "@/components/FirebaseAuthBootstrap";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const pressStart2p = Press_Start_2P({
  variable: "--font-press-start-2p",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kovu",
  description: "Gamified daily habits across health, learning, work, and life.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${pressStart2p.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <FirebaseAuthBootstrap />
        <SerwistProvider swUrl="/serwist/sw.js">{children}</SerwistProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- layout.test.tsx`
Expected: PASS

- [ ] **Step 5: Extend globals.css with category and semantic feedback tokens**

Add to the `:root` block in `src/app/globals.css` (after the existing `--kovu-*` lines):

```css
  --kovu-cat-health: var(--kovu-green);
  --kovu-cat-learning: #3a6ea5;
  --kovu-cat-workflow: var(--kovu-amber);
  --kovu-cat-hygiene: #4fb3bf;
  --kovu-cat-mental_health: #8a5fb0;
  --kovu-cat-spirituality: #c9a227;
  --kovu-cat-relationships: #d16b8f;
  --kovu-cat-career_outreach: var(--kovu-burnt);
  --kovu-cat-projects: #6b8e9e;

  --kovu-feedback-success: var(--kovu-green);
  --kovu-feedback-milestone: var(--kovu-gold);
  --kovu-feedback-danger: #c0392b;
```

These mirror the `CategoryId` union in `src/lib/types.ts` exactly (`health`, `learning`, `workflow`, `hygiene`, `mental_health`, `spirituality`, `relationships`, `career_outreach`, `projects`) — Task 2's TS map must use the same 9 keys and hex values.

- [ ] **Step 6: Commit**

```bash
git add src/app/layout.tsx src/app/layout.test.tsx src/app/globals.css
git commit -m "feat: wire self-hosted pixel font and extend design tokens"
```

---

## Task 2: Category color map

**Files:**
- Create: `src/lib/design/categoryColors.ts`
- Test: `src/lib/design/categoryColors.test.ts`

**Interfaces:**
- Consumes: `CategoryId` from `src/lib/types.ts`
- Produces: `CATEGORY_COLORS: Record<CategoryId, string>`, `dimCategoryColor(hex: string): string`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/design/categoryColors.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- categoryColors.test.ts`
Expected: FAIL with "Cannot find module './categoryColors'"

- [ ] **Step 3: Implement the map**

```ts
// src/lib/design/categoryColors.ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- categoryColors.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/design/categoryColors.ts src/lib/design/categoryColors.test.ts
git commit -m "feat: add category color map for design system"
```

---

## Task 3: Mood icon component (replaces emoji in the thought bubble)

**Files:**
- Create: `src/components/mascot/moodIcons.tsx`
- Test: `src/components/mascot/moodIcons.test.tsx`

**Interfaces:**
- Consumes: `MascotMood` from `src/lib/mascot/mascotState.ts`
- Produces: `MoodIcon({ mood, size }: { mood: MascotMood; size?: number })` — a small hand-authored pixel-grid SVG (same dot-grid technique as the existing `lionPixelArt.ts`, kept as inline SVG rather than a raster asset since it's tiny and needs no art-generation pipeline).

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/mascot/moodIcons.test.tsx
import { render, screen } from "@testing-library/react";
import { MoodIcon } from "./moodIcons";

describe("MoodIcon", () => {
  it("renders a distinct pixel icon per mood", () => {
    const { unmount } = render(<MoodIcon mood="energetic" />);
    const energeticDots = screen.getByTestId("mood-icon").querySelectorAll("rect").length;
    unmount();

    render(<MoodIcon mood="sleepy" />);
    const sleepyDots = screen.getByTestId("mood-icon").querySelectorAll("rect").length;

    expect(energeticDots).toBeGreaterThan(0);
    expect(sleepyDots).toBeGreaterThan(0);
  });

  it("exposes the mood via a data attribute instead of text content", () => {
    render(<MoodIcon mood="content" />);
    const icon = screen.getByTestId("mood-icon");
    expect(icon).toHaveAttribute("data-mood", "content");
    expect(icon.textContent).toBe("");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- moodIcons.test.tsx`
Expected: FAIL with "Cannot find module './moodIcons'"

- [ ] **Step 3: Implement the icons**

```tsx
// src/components/mascot/moodIcons.tsx
import type { MascotMood } from "@/lib/mascot/mascotState";

interface Dot {
  x: number;
  y: number;
  color: string;
}

const SPARK = "#e0a548";
const LEAF = "#5b7b3c";
const ZZZ = "#3a2b52";

const MOOD_DOTS: Record<MascotMood, Dot[]> = {
  energetic: [
    { x: 3, y: 0, color: SPARK }, { x: 1, y: 2, color: SPARK }, { x: 5, y: 2, color: SPARK },
    { x: 3, y: 4, color: SPARK }, { x: 2, y: 5, color: SPARK }, { x: 4, y: 5, color: SPARK },
  ],
  content: [
    { x: 3, y: 1, color: LEAF }, { x: 2, y: 2, color: LEAF }, { x: 4, y: 2, color: LEAF },
    { x: 1, y: 3, color: LEAF }, { x: 5, y: 3, color: LEAF }, { x: 3, y: 4, color: LEAF },
  ],
  sleepy: [
    { x: 1, y: 4, color: ZZZ }, { x: 2, y: 4, color: ZZZ },
    { x: 3, y: 2, color: ZZZ }, { x: 4, y: 2, color: ZZZ },
    { x: 5, y: 0, color: ZZZ }, { x: 6, y: 0, color: ZZZ },
  ],
};

interface MoodIconProps {
  mood: MascotMood;
  size?: number;
}

export function MoodIcon({ mood, size = 20 }: MoodIconProps) {
  return (
    <svg
      data-testid="mood-icon"
      data-mood={mood}
      role="img"
      aria-label={`Kovu is feeling ${mood}`}
      width={size}
      height={size}
      viewBox="0 0 7 6"
      shapeRendering="crispEdges"
    >
      {MOOD_DOTS[mood].map((dot, i) => (
        <rect key={i} x={dot.x} y={dot.y} width={1} height={1} fill={dot.color} />
      ))}
    </svg>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- moodIcons.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/mascot/moodIcons.tsx src/components/mascot/moodIcons.test.tsx
git commit -m "feat: add pixel mood icons"
```

---

## Task 4: Mascot sprite sheet metadata

**Files:**
- Create: `src/components/mascot/mascotSpriteSheets.ts`
- Test: `src/components/mascot/mascotSpriteSheets.test.ts`

**Interfaces:**
- Consumes: `MascotStage`, `MascotMood` from `src/lib/mascot/mascotState.ts`
- Produces:
  - `interface SpriteSheetMeta { src: string; frameCount: number; frameSize: number; stepMs: number }`
  - `MASCOT_SPRITE_SHEETS: Record<MascotStage, Record<MascotMood, { idle: SpriteSheetMeta; reaction: SpriteSheetMeta }>>`
  - `LEVEL_UP_SPRITE_SHEETS: Record<"young_lion" | "maned_adult", SpriteSheetMeta>`

- [ ] **Step 1: Write the failing test**

```ts
// src/components/mascot/mascotSpriteSheets.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- mascotSpriteSheets.test.ts`
Expected: FAIL with "Cannot find module './mascotSpriteSheets'"

- [ ] **Step 3: Implement the metadata**

```ts
// src/components/mascot/mascotSpriteSheets.ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- mascotSpriteSheets.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/mascot/mascotSpriteSheets.ts src/components/mascot/mascotSpriteSheets.test.ts
git commit -m "feat: add mascot sprite sheet metadata"
```

---

## Task 5: Generate the mascot sprite sheet art assets

**Files:**
- Create: 18 idle/reaction PNGs under `public/sprites/kovu/{stage}/{mood}/{idle,reaction}.png` (3 stages × 3 moods × 2 animations)
- Create: 2 level-up PNGs under `public/sprites/kovu/level-up/{to-young-lion,to-maned-adult}.png`
- Create: `scripts/pack-sprite-sheet.mjs`
- Modify: `package.json` (add `sharp` devDependency and a `pack-sprites` script)

This task produces real image files, not code with a pass/fail test — verification is visual (open each PNG and confirm it's a horizontal filmstrip of the right frame count and size) plus the automated dimension check in Step 4.

- [ ] **Step 1: Install the packing dependency**

```bash
npm install --save-dev sharp
```

- [ ] **Step 2: Generate individual pixel-art frames**

For each of the 27 animations below, use an AI image generation tool (or the `canvas-design` skill) with this prompt template, generating one square frame image at a time at 64x64px (96x96px for level-up frames), then hand-adjust in an image editor to snap every edge to a strict pixel grid and quantize colors to the existing savanna palette (`--kovu-gold #e0a548`, `--kovu-burnt #c4652b`, `--kovu-green #5b7b3c`, `--kovu-dusk #3a2b52`, `--kovu-navy #1a1224`, `--kovu-bone #f4e8c8`, `--kovu-amber #b8863a`, plus mane color `#8a5020`/`#c4652b` and belly `#efb96e` from `src/components/mascot/lionPixelArt.ts`):

> "16-bit SNES-style pixel art sprite of a [STAGE_DESCRIPTION] lion cub character, [MOOD_DESCRIPTION] pose, frame [N] of an [FRAME_COUNT]-frame animation loop, flat color palette limited to warm savanna gold/burnt-orange/olive-green/dusk-purple tones, transparent background, crisp pixel edges, no anti-aliasing, square canvas, facing forward"

Substitute per combination:

| Stage | STAGE_DESCRIPTION |
|---|---|
| cub | small round-eared lion cub, no mane |
| young_lion | adolescent lion with a short scruffy mane |
| maned_adult | full-grown lion with a large flowing mane |

| Mood | MOOD_DESCRIPTION (idle) | MOOD_DESCRIPTION (reaction) |
|---|---|---|
| energetic | bouncing on toes, tail flicking, ears perked | leaping into a playful pounce, mouth open in a cheer |
| content | standing calmly, slow blink, tail swaying | sitting up and giving an approving nod |
| sleepy | lying down, eyes drooping, slow breathing | lifting head up with a small stretch |

Save each frame set as `frame-0.png` … `frame-3.png` in a scratch directory before packing (Step 3).

- [ ] **Step 3: Pack frames into horizontal sprite sheets**

```js
// scripts/pack-sprite-sheet.mjs
import sharp from "sharp";
import { readdir } from "node:fs/promises";
import path from "node:path";

const [, , frameDir, outputPath, frameSizeArg] = process.argv;
const frameSize = Number(frameSizeArg);

async function packSheet() {
  const files = (await readdir(frameDir))
    .filter((f) => f.endsWith(".png"))
    .sort();

  const composites = files.map((file, i) => ({
    input: path.join(frameDir, file),
    left: i * frameSize,
    top: 0,
  }));

  await sharp({
    create: {
      width: frameSize * files.length,
      height: frameSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(outputPath);

  console.log(`Packed ${files.length} frames into ${outputPath}`);
}

packSheet();
```

Add to `package.json` `"scripts"`:

```json
"pack-sprites": "node scripts/pack-sprite-sheet.mjs"
```

Run once per animation (27 total), e.g.:

```bash
node scripts/pack-sprite-sheet.mjs ./scratch/cub-energetic-idle public/sprites/kovu/cub/energetic/idle.png 64
node scripts/pack-sprite-sheet.mjs ./scratch/cub-energetic-reaction public/sprites/kovu/cub/energetic/reaction.png 64
# ...repeat for young_lion, maned_adult × energetic, content, sleepy
node scripts/pack-sprite-sheet.mjs ./scratch/level-up-young-lion public/sprites/kovu/level-up/to-young-lion.png 96
node scripts/pack-sprite-sheet.mjs ./scratch/level-up-maned-adult public/sprites/kovu/level-up/to-maned-adult.png 96
```

- [ ] **Step 4: Verify sheet dimensions match the metadata from Task 4**

```bash
node -e "
const sharp = require('sharp');
const { MASCOT_SPRITE_SHEETS } = require('./src/components/mascot/mascotSpriteSheets.ts');
"
```

Simpler manual check — for each packed file, confirm width == `frameCount * frameSize` and height == `frameSize`:

```bash
file public/sprites/kovu/cub/energetic/idle.png
```

Expected: `PNG image data, 256 x 64` (4 frames × 64px) for idle sheets, `256 x 64` for reaction sheets, `576 x 96` (6 frames × 96px) for level-up sheets.

- [ ] **Step 5: Commit**

```bash
git add public/sprites scripts/pack-sprite-sheet.mjs package.json package-lock.json
git commit -m "feat: add mascot pixel-art sprite sheet assets"
```

---

## Task 6: Rework MascotSprite to render raster sprite sheets

**Files:**
- Modify: `src/components/mascot/MascotSprite.tsx`
- Modify: `src/components/mascot/MascotSprite.test.tsx`
- Modify: `src/app/globals.css` (sprite animation keyframes)

**Interfaces:**
- Consumes: `MASCOT_SPRITE_SHEETS`, `SpriteSheetMeta` from `src/components/mascot/mascotSpriteSheets.ts`; `MascotStage`, `MascotMood` from `src/lib/mascot/mascotState.ts`
- Produces: `MascotSprite({ stage, mood, size, reacting, onTap }: MascotSpriteProps)` — same prop signature as before, `data-testid="mascot-sprite"`, `data-stage`, `data-mood` preserved for any other consumer.

- [ ] **Step 1: Replace the existing pixel-count test with a sprite-sheet-source test**

```tsx
// src/components/mascot/MascotSprite.test.tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { MascotSprite } from "./MascotSprite";
import { MASCOT_SPRITE_SHEETS } from "./mascotSpriteSheets";

describe("MascotSprite", () => {
  it("renders with the stage and mood reflected in data attributes", () => {
    render(<MascotSprite stage="cub" mood="energetic" />);
    const sprite = screen.getByTestId("mascot-sprite");
    expect(sprite).toHaveAttribute("data-stage", "cub");
    expect(sprite).toHaveAttribute("data-mood", "energetic");
  });

  it("uses the idle sprite sheet for the given stage/mood by default", () => {
    render(<MascotSprite stage="young_lion" mood="sleepy" />);
    const sprite = screen.getByTestId("mascot-sprite");
    expect(sprite).toHaveStyle({
      backgroundImage: `url(${MASCOT_SPRITE_SHEETS.young_lion.sleepy.idle.src})`,
    });
  });

  it("switches to the reaction sprite sheet when reacting is true", () => {
    render(<MascotSprite stage="cub" mood="content" reacting />);
    const sprite = screen.getByTestId("mascot-sprite");
    expect(sprite).toHaveStyle({
      backgroundImage: `url(${MASCOT_SPRITE_SHEETS.cub.content.reaction.src})`,
    });
  });

  it("applies pixelated image rendering", () => {
    render(<MascotSprite stage="cub" mood="content" />);
    expect(screen.getByTestId("mascot-sprite")).toHaveStyle({ imageRendering: "pixelated" });
  });

  it("calls onTap when clicked", () => {
    const onTap = jest.fn();
    render(<MascotSprite stage="cub" mood="content" onTap={onTap} />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- MascotSprite.test.tsx`
Expected: FAIL — current implementation renders an `<svg>` with no `backgroundImage` style.

- [ ] **Step 3: Add sprite-sheet keyframes to globals.css**

```css
@keyframes sprite-play {
  from { background-position: 0 0; }
  to { background-position: -100% 0; }
}
```

- [ ] **Step 4: Rewrite MascotSprite**

```tsx
// src/components/mascot/MascotSprite.tsx
"use client";

import type { CSSProperties } from "react";
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import { MASCOT_SPRITE_SHEETS } from "./mascotSpriteSheets";

interface MascotSpriteProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
  reacting?: boolean;
  onTap?: () => void;
}

export function MascotSprite({ stage, mood, size = 128, reacting = false, onTap }: MascotSpriteProps) {
  const sheets = MASCOT_SPRITE_SHEETS[stage][mood];
  const sheet = reacting ? sheets.reaction : sheets.idle;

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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- MascotSprite.test.tsx`
Expected: PASS

- [ ] **Step 6: Delete the now-unused SVG art data**

```bash
rm src/components/mascot/lionPixelArt.ts
```

Check for other importers before deleting:

```bash
grep -rl "lionPixelArt" src
```

Expected: only `MascotSprite.tsx` (already rewritten) and no remaining references. If `StreakFlameIcon` (Task 8) or `moodIcons.tsx` (Task 3) end up wanting to reuse the `PixelDot` shape, redefine it locally in that file rather than reintroducing this import.

- [ ] **Step 7: Commit**

```bash
git add src/components/mascot/MascotSprite.tsx src/components/mascot/MascotSprite.test.tsx src/app/globals.css
git rm src/components/mascot/lionPixelArt.ts
git commit -m "feat: render mascot from raster sprite sheets instead of SVG dots"
```

---

## Task 7: Update MascotCompanion for icon-based mood display and level-up flash

**Files:**
- Modify: `src/components/mascot/MascotCompanion.tsx`
- Modify: `src/components/mascot/MascotCompanion.test.tsx`
- Modify: `src/app/globals.css` (level-up flash keyframes)

**Interfaces:**
- Consumes: `MoodIcon` from `./moodIcons`; `LEVEL_UP_SPRITE_SHEETS` from `./mascotSpriteSheets`
- Produces: `MascotCompanion({ stage, mood, size, justLeveledUp }: MascotCompanionProps)` — adds an optional `justLeveledUp` prop (defaults `false`) that plays the transformation-flash banner once.

- [ ] **Step 1: Update the failing tests for icon-based bubble and level-up flash**

```tsx
// src/components/mascot/MascotCompanion.test.tsx
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MascotCompanion } from "./MascotCompanion";

describe("MascotCompanion", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("does not show a thought bubble before any tap", () => {
    render(<MascotCompanion stage="cub" mood="energetic" />);
    expect(screen.queryByTestId("mascot-thought-bubble")).not.toBeInTheDocument();
  });

  it("shows a mood icon (not text) in the thought bubble after tapping the sprite", () => {
    render(<MascotCompanion stage="cub" mood="sleepy" />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    const bubble = screen.getByTestId("mascot-thought-bubble");
    expect(bubble.querySelector('[data-testid="mood-icon"]')).toHaveAttribute("data-mood", "sleepy");
  });

  it("hides the thought bubble again after the visible duration elapses", () => {
    render(<MascotCompanion stage="cub" mood="content" />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(screen.getByTestId("mascot-thought-bubble")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(2100);
    });
    expect(screen.queryByTestId("mascot-thought-bubble")).not.toBeInTheDocument();
  });

  it("shows a level-up banner when justLeveledUp is true", () => {
    render(<MascotCompanion stage="young_lion" mood="content" justLeveledUp />);
    expect(screen.getByTestId("mascot-levelup-banner")).toHaveTextContent("Kovu is now a Young Lion!");
  });

  it("does not show a level-up banner by default", () => {
    render(<MascotCompanion stage="young_lion" mood="content" />);
    expect(screen.queryByTestId("mascot-levelup-banner")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- MascotCompanion.test.tsx`
Expected: FAIL — bubble still renders emoji text, no `justLeveledUp` prop or banner exists.

- [ ] **Step 3: Add level-up flash keyframes to globals.css**

```css
@keyframes levelup-flash {
  0% { opacity: 0; transform: scale(0.8); }
  20% { opacity: 1; transform: scale(1.05); }
  80% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1); }
}

.mascot-levelup-banner {
  animation: levelup-flash 2400ms steps(8) forwards;
  font-family: var(--font-pixel), monospace;
  font-size: 11px;
  text-align: center;
  color: var(--kovu-navy);
  background: var(--kovu-gold);
  padding: 6px 10px;
  position: absolute;
  bottom: -28px;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
}
```

- [ ] **Step 4: Implement the updated component**

```tsx
// src/components/mascot/MascotCompanion.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import { MascotSprite } from "./MascotSprite";
import { MoodIcon } from "./moodIcons";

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
}

export function MascotCompanion({ stage, mood, size = 128, justLeveledUp = false }: MascotCompanionProps) {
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
      <MascotSprite stage={stage} mood={mood} size={size} reacting={justLeveledUp} onTap={handleTap} />
    </div>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- MascotCompanion.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/mascot/MascotCompanion.tsx src/components/mascot/MascotCompanion.test.tsx src/app/globals.css
git commit -m "feat: icon-based mood bubble and level-up banner on MascotCompanion"
```

---

## Task 8: Streak flame icon with tiered brightness

**Files:**
- Create: `src/components/StreakFlameIcon.tsx`
- Test: `src/components/StreakFlameIcon.test.tsx`

**Interfaces:**
- Produces: `StreakFlameIcon({ streak, size }: { streak: number; size?: number })` — `tier` (1/2/3) derived internally from `streak` (1: streak 1-6, 2: streak 7-29, 3: streak 30+), exposed as `data-tier` for testing.

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/StreakFlameIcon.test.tsx
import { render, screen } from "@testing-library/react";
import { StreakFlameIcon } from "./StreakFlameIcon";

describe("StreakFlameIcon", () => {
  it("renders tier 1 for a short streak", () => {
    render(<StreakFlameIcon streak={3} />);
    expect(screen.getByTestId("streak-flame")).toHaveAttribute("data-tier", "1");
  });

  it("renders tier 2 for a week-plus streak", () => {
    render(<StreakFlameIcon streak={10} />);
    expect(screen.getByTestId("streak-flame")).toHaveAttribute("data-tier", "2");
  });

  it("renders tier 3 for a 30-day-plus streak", () => {
    render(<StreakFlameIcon streak={45} />);
    expect(screen.getByTestId("streak-flame")).toHaveAttribute("data-tier", "3");
  });

  it("renders more pixels at higher tiers", () => {
    const { unmount } = render(<StreakFlameIcon streak={3} />);
    const tier1Dots = screen.getByTestId("streak-flame").querySelectorAll("rect").length;
    unmount();

    render(<StreakFlameIcon streak={45} />);
    const tier3Dots = screen.getByTestId("streak-flame").querySelectorAll("rect").length;

    expect(tier3Dots).toBeGreaterThan(tier1Dots);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- StreakFlameIcon.test.tsx`
Expected: FAIL with "Cannot find module './StreakFlameIcon'"

- [ ] **Step 3: Implement the icon**

```tsx
// src/components/StreakFlameIcon.tsx
interface Dot {
  x: number;
  y: number;
  color: string;
}

const TIER1_COLOR = "#b8863a";
const TIER2_COLOR = "#e0a548";
const TIER3_COLOR = "#f4c86b";

const TIER1_DOTS: Dot[] = [
  { x: 2, y: 1, color: TIER1_COLOR }, { x: 1, y: 3, color: TIER1_COLOR },
  { x: 2, y: 3, color: TIER1_COLOR }, { x: 3, y: 3, color: TIER1_COLOR },
  { x: 1, y: 4, color: TIER1_COLOR }, { x: 2, y: 4, color: TIER1_COLOR }, { x: 3, y: 4, color: TIER1_COLOR },
];

const TIER2_DOTS: Dot[] = TIER1_DOTS.map((d) => ({ ...d, color: TIER2_COLOR })).concat([
  { x: 2, y: 0, color: TIER2_COLOR },
  { x: 0, y: 4, color: TIER2_COLOR }, { x: 4, y: 4, color: TIER2_COLOR },
]);

const TIER3_DOTS: Dot[] = TIER2_DOTS.map((d) => ({ ...d, color: TIER3_COLOR })).concat([
  { x: 1, y: 0, color: TIER3_COLOR }, { x: 3, y: 0, color: TIER3_COLOR },
  { x: 0, y: 3, color: TIER3_COLOR }, { x: 4, y: 3, color: TIER3_COLOR },
]);

function tierForStreak(streak: number): 1 | 2 | 3 {
  if (streak >= 30) return 3;
  if (streak >= 7) return 2;
  return 1;
}

const TIER_DOTS: Record<1 | 2 | 3, Dot[]> = {
  1: TIER1_DOTS,
  2: TIER2_DOTS,
  3: TIER3_DOTS,
};

interface StreakFlameIconProps {
  streak: number;
  size?: number;
}

export function StreakFlameIcon({ streak, size = 16 }: StreakFlameIconProps) {
  const tier = tierForStreak(streak);

  return (
    <svg
      data-testid="streak-flame"
      data-tier={tier}
      role="img"
      aria-label={`${streak} day streak`}
      width={size}
      height={size}
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
    >
      {TIER_DOTS[tier].map((dot, i) => (
        <rect key={i} x={dot.x} y={dot.y} width={1} height={1} fill={dot.color} />
      ))}
    </svg>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- StreakFlameIcon.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/StreakFlameIcon.tsx src/components/StreakFlameIcon.test.tsx
git commit -m "feat: add tiered pixel streak flame icon"
```

---

## Task 9: CheckInBurst feedback component

**Files:**
- Create: `src/components/CheckInBurst.tsx`
- Test: `src/components/CheckInBurst.test.tsx`
- Modify: `src/app/globals.css` (square-particle and points-pop keyframes)

**Interfaces:**
- Produces: `CheckInBurst({ points, burstKey }: { points: number; burstKey: number })` — renders nothing when `burstKey` is `0`; renders a fresh burst of savanna-colored square particles plus a rising "+N pts" pop each time `burstKey` changes to a new non-zero value.

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/CheckInBurst.test.tsx
import { render, screen, act } from "@testing-library/react";
import { CheckInBurst } from "./CheckInBurst";

describe("CheckInBurst", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders nothing when burstKey is 0", () => {
    render(<CheckInBurst points={5} burstKey={0} />);
    expect(screen.queryByTestId("checkin-burst")).not.toBeInTheDocument();
  });

  it("renders square particles and a points pop when burstKey is non-zero", () => {
    render(<CheckInBurst points={5} burstKey={1} />);
    expect(screen.getByTestId("checkin-burst")).toBeInTheDocument();
    expect(screen.getAllByTestId("burst-particle").length).toBeGreaterThan(0);
    expect(screen.getByTestId("points-pop")).toHaveTextContent("+5 pts");
  });

  it("re-triggers when burstKey changes", () => {
    const { rerender } = render(<CheckInBurst points={5} burstKey={1} />);
    act(() => {
      jest.advanceTimersByTime(700);
    });
    expect(screen.queryByTestId("checkin-burst")).not.toBeInTheDocument();

    rerender(<CheckInBurst points={5} burstKey={2} />);
    expect(screen.getByTestId("checkin-burst")).toBeInTheDocument();
  });

  it("clears itself after the burst duration", () => {
    render(<CheckInBurst points={5} burstKey={1} />);
    act(() => {
      jest.advanceTimersByTime(700);
    });
    expect(screen.queryByTestId("checkin-burst")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- CheckInBurst.test.tsx`
Expected: FAIL with "Cannot find module './CheckInBurst'"

- [ ] **Step 3: Add particle/points-pop keyframes to globals.css**

```css
@keyframes square-burst {
  0% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
  100% {
    transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.4);
    opacity: 0;
  }
}

.burst-particle {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 7px;
  height: 7px;
  pointer-events: none;
  animation: square-burst 600ms steps(6) forwards;
}

@keyframes points-pop-rise {
  0% { transform: translate(-50%, 0); opacity: 1; }
  100% { transform: translate(-50%, -28px); opacity: 0; }
}

.points-pop {
  position: absolute;
  top: 0;
  left: 50%;
  font-family: var(--font-pixel), monospace;
  font-size: 11px;
  color: var(--kovu-feedback-milestone);
  animation: points-pop-rise 650ms steps(5) forwards;
  pointer-events: none;
  white-space: nowrap;
}
```

- [ ] **Step 4: Implement the component**

```tsx
// src/components/CheckInBurst.tsx
"use client";

import { useEffect, useState } from "react";

const SAVANNA_PARTICLE_COLORS = ["#e0a548", "#c4652b", "#5b7b3c", "#b8863a", "#3a2b52"];
const BURST_VISIBLE_MS = 650;

interface Particle {
  id: number;
  color: string;
  tx: number;
  ty: number;
}

function makeParticles(count = 8): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const distance = 28 + Math.random() * 18;
    return {
      id: i,
      color: SAVANNA_PARTICLE_COLORS[i % SAVANNA_PARTICLE_COLORS.length],
      tx: Math.cos(angle) * distance,
      ty: Math.sin(angle) * distance,
    };
  });
}

interface CheckInBurstProps {
  points: number;
  burstKey: number;
}

export function CheckInBurst({ points, burstKey }: CheckInBurstProps) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (burstKey === 0) return;
    setParticles(makeParticles());
    const timeoutId = window.setTimeout(() => setParticles([]), BURST_VISIBLE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [burstKey]);

  if (burstKey === 0 || particles.length === 0) return null;

  return (
    <span data-testid="checkin-burst" className="relative inline-block">
      {particles.map((p) => (
        <span
          key={p.id}
          data-testid="burst-particle"
          className="burst-particle"
          style={{ backgroundColor: p.color, "--tx": `${p.tx}px`, "--ty": `${p.ty}px` } as React.CSSProperties}
        />
      ))}
      <span data-testid="points-pop" className="points-pop">
        +{points} pts
      </span>
    </span>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- CheckInBurst.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/CheckInBurst.tsx src/components/CheckInBurst.test.tsx src/app/globals.css
git commit -m "feat: add CheckInBurst pixel-particle and points-pop feedback"
```

---

## Task 10: Integrate CheckInBurst into PawCheckButton

**Files:**
- Modify: `src/components/PawCheckButton.tsx`
- Create: `src/components/PawCheckButton.test.tsx` (none exists yet)
- Modify: `src/components/HabitCard.tsx`
- Modify: `src/components/HabitCard.test.tsx`

**Interfaces:**
- Consumes: `CheckInBurst` from `./CheckInBurst`
- Produces: `PawCheckButton` gains a required `pointValue: number` prop; `HabitCard` passes `habit.pointValue` through.

- [ ] **Step 1: Write the failing tests**

```tsx
// src/components/PawCheckButton.test.tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { PawCheckButton } from "./PawCheckButton";

describe("PawCheckButton", () => {
  it("calls onCheckIn when unchecked and clicked", () => {
    const onCheckIn = jest.fn();
    render(<PawCheckButton checked={false} pointValue={5} onCheckIn={onCheckIn} onCheckOut={() => {}} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onCheckIn).toHaveBeenCalledTimes(1);
  });

  it("calls onCheckOut when checked and clicked", () => {
    const onCheckOut = jest.fn();
    render(<PawCheckButton checked pointValue={5} onCheckIn={() => {}} onCheckOut={onCheckOut} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onCheckOut).toHaveBeenCalledTimes(1);
  });

  it("shows a CheckInBurst with the button's point value after checking in", () => {
    render(<PawCheckButton checked={false} pointValue={7} onCheckIn={() => {}} onCheckOut={() => {}} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByTestId("points-pop")).toHaveTextContent("+7 pts");
  });
});
```

Update `src/components/HabitCard.test.tsx` — add one assertion to the existing "calls onCheckIn" test:

```tsx
  it("passes the habit's point value to the check-in button", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /check in/i }));
    expect(screen.getByTestId("points-pop")).toHaveTextContent("+5 pts");
  });
```

(`habit.pointValue` is `5` in the existing fixture at the top of the file.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- PawCheckButton.test.tsx HabitCard.test.tsx`
Expected: FAIL — `pointValue` prop doesn't exist yet, no `points-pop` renders.

- [ ] **Step 3: Update PawCheckButton to use CheckInBurst**

```tsx
// src/components/PawCheckButton.tsx
"use client";

import { useState } from "react";
import { CheckInBurst } from "./CheckInBurst";

interface PawCheckButtonProps {
  checked: boolean;
  pointValue: number;
  onCheckIn: () => void;
  onCheckOut: () => void;
}

export function PawCheckButton({ checked, pointValue, onCheckIn, onCheckOut }: PawCheckButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [popping, setPopping] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  function handleClick() {
    if (checked) {
      onCheckOut();
      return;
    }
    onCheckIn();
    setPopping(true);
    setBurstKey((k) => k + 1);
    window.setTimeout(() => setPopping(false), 400);
  }

  return (
    <span className="relative inline-flex items-center justify-center">
      <CheckInBurst points={pointValue} burstKey={burstKey} />
      <button
        type="button"
        aria-label={checked ? "Checked in — tap to undo" : "Check in"}
        aria-pressed={checked}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onClick={handleClick}
        className={`relative z-0 rounded-full p-2.5 transition-transform duration-150 ease-out ${
          pressed ? "scale-75" : "scale-100"
        } ${popping ? "paw-pop" : ""} ${
          checked ? "bg-emerald-600" : "bg-gray-700 hover:bg-gray-600"
        }`}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
          <g fill={checked ? "white" : "none"} stroke="white" strokeWidth={checked ? 0 : 1.6}>
            <ellipse cx="12" cy="16" rx="6" ry="5" />
            <circle cx="5" cy="9" r="2.3" />
            <circle cx="9" cy="5.2" r="2.4" />
            <circle cx="15" cy="5.2" r="2.4" />
            <circle cx="19" cy="9" r="2.3" />
          </g>
        </svg>
      </button>
    </span>
  );
}
```

- [ ] **Step 4: Pass pointValue through HabitCard**

In `src/components/HabitCard.tsx`, update the `<PawCheckButton>` usage:

```tsx
      <PawCheckButton
        checked={checkedInToday}
        pointValue={habit.pointValue}
        onCheckIn={() => onCheckIn(habit.id)}
        onCheckOut={() => onCheckOut(habit.id)}
      />
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -- PawCheckButton.test.tsx HabitCard.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/PawCheckButton.tsx src/components/PawCheckButton.test.tsx src/components/HabitCard.tsx src/components/HabitCard.test.tsx
git commit -m "feat: wire CheckInBurst points-pop into the check-in button"
```

---

## Task 11: Re-skin HabitCard and TaskList with pixel primitives

**Files:**
- Modify: `src/components/HabitCard.tsx`
- Modify: `src/components/HabitCard.test.tsx`
- Modify: `src/components/TaskList.tsx`

**Interfaces:**
- Consumes: `PixelCard` from `./pixel/PixelCard`, `PixelCheckbox` from `./pixel/PixelCheckbox`, `StreakFlameIcon` from `./StreakFlameIcon`

- [ ] **Step 1: Update the failing HabitCard test for the flame icon**

Add to `src/components/HabitCard.test.tsx`:

```tsx
  it("shows a streak flame icon instead of an emoji", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    expect(screen.getByTestId("streak-flame")).toBeInTheDocument();
    expect(screen.queryByText(/🔥/)).not.toBeInTheDocument();
  });

  it("wraps content in a PixelCard", () => {
    const { container } = render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    expect(container.querySelector(".pixel-card")).toBeInTheDocument();
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- HabitCard.test.tsx`
Expected: FAIL — no `.pixel-card` wrapper, no `streak-flame` testid yet, emoji still present.

- [ ] **Step 3: Rewrite HabitCard**

```tsx
// src/components/HabitCard.tsx
import type { Habit } from "@/lib/types";
import { PawCheckButton } from "./PawCheckButton";
import { PixelCard } from "./pixel/PixelCard";
import { StreakFlameIcon } from "./StreakFlameIcon";

interface HabitCardProps {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
  onCheckOut: (habitId: string) => void;
  checkedInToday?: boolean;
}

export function HabitCard({ habit, onCheckIn, onCheckOut, checkedInToday = false }: HabitCardProps) {
  return (
    <PixelCard className="flex items-center justify-between">
      <div>
        <p className="font-medium">{habit.name}</p>
        <p className="text-sm flex items-center gap-1.5">
          <StreakFlameIcon streak={habit.currentStreak} />
          {habit.currentStreak} day streak (best: {habit.longestStreak})
        </p>
      </div>
      <PawCheckButton
        checked={checkedInToday}
        pointValue={habit.pointValue}
        onCheckIn={() => onCheckIn(habit.id)}
        onCheckOut={() => onCheckOut(habit.id)}
      />
    </PixelCard>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- HabitCard.test.tsx`
Expected: PASS

- [ ] **Step 5: Re-skin TaskList with PixelCheckbox/PixelCard (no test changes — behavior unchanged, only markup)**

```tsx
// src/components/TaskList.tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { toggleTaskDone } from "@/lib/firestore/tasks";
import { PixelCard } from "./pixel/PixelCard";
import { PixelCheckbox } from "./pixel/PixelCheckbox";
import type { TaskItem } from "@/lib/types";

export function TaskList() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  async function reload() {
    const db = getFirestoreClient();
    const snap = await getDocs(collection(db, "tasks"));
    setTasks(snap.docs.map((d) => d.data() as TaskItem));
  }

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      await reload();
    })();
  }, []);

  async function handleToggle(task: TaskItem) {
    await toggleTaskDone(task.id, !task.done);
    await reload();
  }

  return (
    <ul className="flex flex-col gap-2">
      {tasks.map((task) => (
        <li key={task.id}>
          <PixelCard>
            <PixelCheckbox checked={task.done} onChange={() => handleToggle(task)} label={task.name} />
          </PixelCard>
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 6: Run the full test suite**

Run: `npm test`
Expected: all tests PASS (no test file targets `TaskList.tsx` directly today, so this step only guards against regressions elsewhere).

- [ ] **Step 7: Commit**

```bash
git add src/components/HabitCard.tsx src/components/HabitCard.test.tsx src/components/TaskList.tsx
git commit -m "feat: re-skin HabitCard and TaskList with pixel primitives"
```

---

## Task 12: Re-theme HeatmapGrid, StreakCalendar, and PointsTrendChart

**Files:**
- Modify: `src/app/globals.css` (heatmap color-scale override)
- Modify: `src/components/PointsTrendChart.tsx`

No component logic changes in this task — `HeatmapGrid.tsx` and `StreakCalendar.tsx` need no code edits, only the CSS override; verification is visual, not test-driven.

- [ ] **Step 1: Override react-calendar-heatmap's default color scale**

Add to `src/app/globals.css`:

```css
.react-calendar-heatmap .color-empty {
  fill: var(--kovu-bone);
}
.react-calendar-heatmap .color-scale-1 {
  fill: #cddbb0;
}
.react-calendar-heatmap .color-scale-2 {
  fill: #9db571;
}
.react-calendar-heatmap .color-scale-3 {
  fill: var(--kovu-green);
}
.react-calendar-heatmap .color-scale-4 {
  fill: var(--kovu-dusk);
}
.react-calendar-heatmap rect {
  rx: 0;
  stroke: var(--kovu-navy);
  stroke-width: 1px;
}
```

- [ ] **Step 2: Re-skin PointsTrendChart's recharts styling**

```tsx
// src/components/PointsTrendChart.tsx
"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export interface DailyPoints {
  date: string;
  points: number;
}

const PIXEL_TICK_STYLE = { fontFamily: "var(--font-pixel), monospace", fontSize: 9, fill: "#1a1224" };

export function PointsTrendChart({ data }: { data: DailyPoints[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e0a548" />
        <XAxis dataKey="date" tick={PIXEL_TICK_STYLE} />
        <YAxis tick={PIXEL_TICK_STYLE} />
        <Tooltip
          contentStyle={{
            fontFamily: "var(--font-pixel), monospace",
            fontSize: 10,
            border: "3px solid #1a1224",
            boxShadow: "3px 3px 0 #1a1224",
            background: "#f4e8c8",
          }}
        />
        <Line type="monotone" dataKey="points" stroke="#c4652b" strokeWidth={3} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

- [ ] **Step 3: Run the full test suite to confirm no regressions**

Run: `npm test`
Expected: PASS (no assertions target these two files' visuals directly; this guards against unrelated breakage).

- [ ] **Step 4: Commit**

```bash
git add src/app/globals.css src/components/PointsTrendChart.tsx
git commit -m "feat: re-theme heatmap and points chart to the savanna palette"
```

---

## Task 13: Re-theme the compact MilestoneProgressBar

**Files:**
- Modify: `src/components/MilestoneProgressBar.tsx`
- Modify: `src/components/MilestoneProgressBar.test.tsx`
- Modify: `src/app/globals.css` (segmented bar styles)

**Interfaces:** unchanged prop signature (`name`, `currentStreak`, `targetStreak`).

- [ ] **Step 1: Update the failing test for segmented chunks**

```tsx
// src/components/MilestoneProgressBar.test.tsx
import { render, screen } from "@testing-library/react";
import { MilestoneProgressBar } from "./MilestoneProgressBar";

describe("MilestoneProgressBar", () => {
  it("renders the milestone name and streak progress", () => {
    render(<MilestoneProgressBar name="100 days meditating" currentStreak={42} targetStreak={100} />);
    expect(screen.getByText("100 days meditating")).toBeInTheDocument();
    expect(screen.getByText("42 / 100")).toBeInTheDocument();
  });

  it("renders 10 segment chunks, filling the proportional number", () => {
    render(<MilestoneProgressBar name="Half done" currentStreak={5} targetStreak={10} />);
    const chunks = screen.getAllByTestId("progress-chunk");
    expect(chunks).toHaveLength(10);
    const filled = chunks.filter((c) => c.classList.contains("pixel-progress-chunk--filled"));
    expect(filled).toHaveLength(5);
  });

  it("caps filled chunks at 10 when streak overshoots the target", () => {
    render(<MilestoneProgressBar name="Overshoot test" currentStreak={150} targetStreak={100} />);
    const filled = screen
      .getAllByTestId("progress-chunk")
      .filter((c) => c.classList.contains("pixel-progress-chunk--filled"));
    expect(filled).toHaveLength(10);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- MilestoneProgressBar.test.tsx`
Expected: FAIL — no `progress-chunk` elements exist yet.

- [ ] **Step 3: Add segmented-chunk styles to globals.css**

```css
.pixel-progress-track {
  display: flex;
  gap: 2px;
}

.pixel-progress-chunk {
  flex: 1;
  height: 10px;
  background: var(--kovu-bone);
  border: 1px solid var(--kovu-navy);
}

.pixel-progress-chunk--filled {
  background: var(--kovu-green);
}
```

- [ ] **Step 4: Rewrite the component**

```tsx
// src/components/MilestoneProgressBar.tsx
const SEGMENT_COUNT = 10;

interface MilestoneProgressBarProps {
  name: string;
  currentStreak: number;
  targetStreak: number;
}

export function MilestoneProgressBar({ name, currentStreak, targetStreak }: MilestoneProgressBarProps) {
  const filledChunks = Math.min(
    SEGMENT_COUNT,
    Math.round((currentStreak / targetStreak) * SEGMENT_COUNT)
  );

  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span>{name}</span>
        <span>
          {currentStreak} / {targetStreak}
        </span>
      </div>
      <div className="pixel-progress-track">
        {Array.from({ length: SEGMENT_COUNT }, (_, i) => (
          <div
            key={i}
            data-testid="progress-chunk"
            className={`pixel-progress-chunk ${i < filledChunks ? "pixel-progress-chunk--filled" : ""}`.trim()}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- MilestoneProgressBar.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/MilestoneProgressBar.tsx src/components/MilestoneProgressBar.test.tsx src/app/globals.css
git commit -m "feat: re-theme compact milestone bar into segmented pixel chunks"
```

---

## Task 14: MilestonePath — primary savanna trail visualization

**Files:**
- Create: `src/components/MilestonePath.tsx`
- Test: `src/components/MilestonePath.test.tsx`
- Modify: `src/app/globals.css` (trail tile styles)

**Interfaces:**
- Consumes: same shape as `MilestoneProgressBar` — `{ name: string; currentStreak: number; targetStreak: number }`
- Produces: `MilestonePath(props)` — a row of up to 10 tile steps (checkpoint every 5th tile) with a paw marker at the current position and a flag at the end.

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/MilestonePath.test.tsx
import { render, screen } from "@testing-library/react";
import { MilestonePath } from "./MilestonePath";

describe("MilestonePath", () => {
  it("renders the milestone name and streak progress", () => {
    render(<MilestonePath name="100 days meditating" currentStreak={42} targetStreak={100} />);
    expect(screen.getByText("100 days meditating")).toBeInTheDocument();
    expect(screen.getByText("42 / 100")).toBeInTheDocument();
  });

  it("renders 10 trail tiles with checkpoints every 5th tile", () => {
    render(<MilestonePath name="Trail test" currentStreak={0} targetStreak={10} />);
    const tiles = screen.getAllByTestId("trail-tile");
    expect(tiles).toHaveLength(10);
    expect(tiles[4]).toHaveAttribute("data-tile-kind", "checkpoint");
    expect(tiles[9]).toHaveAttribute("data-tile-kind", "flag");
    expect(tiles[0]).toHaveAttribute("data-tile-kind", "grass");
  });

  it("places the paw marker at the tile matching current progress", () => {
    render(<MilestonePath name="Halfway" currentStreak={5} targetStreak={10} />);
    const marker = screen.getByTestId("trail-marker");
    expect(marker).toHaveAttribute("data-position", "5");
  });

  it("caps the marker position at the final tile when streak overshoots the target", () => {
    render(<MilestonePath name="Overshoot" currentStreak={20} targetStreak={10} />);
    expect(screen.getByTestId("trail-marker")).toHaveAttribute("data-position", "10");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- MilestonePath.test.tsx`
Expected: FAIL with "Cannot find module './MilestonePath'"

- [ ] **Step 3: Add trail tile styles to globals.css**

```css
.trail-track {
  display: flex;
  gap: 2px;
  align-items: flex-end;
  position: relative;
  padding-top: 20px;
}

.trail-tile {
  width: 18px;
  height: 18px;
  border: 1px solid var(--kovu-navy);
  background: var(--kovu-green);
}

.trail-tile[data-tile-kind="checkpoint"] {
  background: var(--kovu-cat-learning, #3a6ea5);
}

.trail-tile[data-tile-kind="flag"] {
  background: var(--kovu-gold);
}

.trail-marker {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  font-size: 14px;
}
```

- [ ] **Step 4: Implement the component**

```tsx
// src/components/MilestonePath.tsx
const TILE_COUNT = 10;
const CHECKPOINT_INTERVAL = 5;
const TILE_WIDTH_PX = 20; // 18px tile + 2px gap, matches .trail-track/.trail-tile in globals.css

interface MilestonePathProps {
  name: string;
  currentStreak: number;
  targetStreak: number;
}

function tileKind(index: number): "grass" | "checkpoint" | "flag" {
  const position = index + 1;
  if (position === TILE_COUNT) return "flag";
  if (position % CHECKPOINT_INTERVAL === 0) return "checkpoint";
  return "grass";
}

export function MilestonePath({ name, currentStreak, targetStreak }: MilestonePathProps) {
  const position = Math.min(TILE_COUNT, Math.round((currentStreak / targetStreak) * TILE_COUNT));

  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span>{name}</span>
        <span>
          {currentStreak} / {targetStreak}
        </span>
      </div>
      <div className="trail-track">
        <span
          data-testid="trail-marker"
          data-position={position}
          className="trail-marker"
          style={{ left: `${position * TILE_WIDTH_PX}px` }}
          aria-hidden="true"
        >
          🐾
        </span>
        {Array.from({ length: TILE_COUNT }, (_, i) => (
          <div key={i} data-testid="trail-tile" data-tile-kind={tileKind(i)} className="trail-tile" />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- MilestonePath.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/MilestonePath.tsx src/components/MilestonePath.test.tsx src/app/globals.css
git commit -m "feat: add MilestonePath savanna trail visualization"
```

---

## Task 15: Assemble the Home page

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/page.test.tsx`

**Interfaces:**
- Consumes: `MascotCompanion` from `@/components/mascot/MascotCompanion`; `stageForLevel`, `moodForHabits` from `@/lib/mascot/mascotState`

- [ ] **Step 1: Write the failing test**

```tsx
// src/app/page.test.tsx
import { render, screen } from "@testing-library/react";
import Home from "./page";

jest.mock("@/components/StreakCalendar", () => ({
  StreakCalendar: () => <div data-testid="streak-calendar" />,
}));
jest.mock("@/components/HabitList", () => ({
  HabitList: () => <div data-testid="habit-list" />,
}));
jest.mock("@/components/TaskList", () => ({
  TaskList: () => <div data-testid="task-list" />,
}));

describe("Home", () => {
  it("renders the mascot hero above the habits and tasks sections", () => {
    render(<Home />);
    const sprite = screen.getByTestId("mascot-sprite");
    const habits = screen.getByTestId("habit-list");
    const tasks = screen.getByTestId("task-list");

    expect(sprite.compareDocumentPosition(habits) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(habits.compareDocumentPosition(tasks) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/app/page.test.tsx`
Expected: FAIL — `page.tsx` doesn't render a `mascot-sprite` yet.

- [ ] **Step 3: Rewrite page.tsx**

Home has no habit/streak data available at the layout level today (it's fetched inside `HabitList`/`StreakCalendar`), so the hero mascot uses a placeholder `cub`/`content` state for now — wiring it to live points/streak data is server-side plumbing outside this visual-redesign plan's scope (see Global Constraints: no data-flow rearchitecture). This keeps the hero present and stylistically correct without inventing new data fetching.

```tsx
// src/app/page.tsx
"use client";

import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { StreakCalendar } from "@/components/StreakCalendar";
import { HabitList } from "@/components/HabitList";
import { TaskList } from "@/components/TaskList";

export default function Home() {
  return (
    <main className="max-w-2xl mx-auto p-6 flex flex-col gap-8">
      <section className="flex flex-col items-center">
        <MascotCompanion stage="cub" mood="content" size={192} />
      </section>
      <section>
        <h2 className="text-lg font-semibold mb-2">Consistency</h2>
        <StreakCalendar />
      </section>
      <section>
        <h1 className="text-2xl font-semibold mb-4">Today&apos;s habits</h1>
        <HabitList />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-4">One-off tasks</h2>
        <TaskList />
      </section>
    </main>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/app/page.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/app/page.test.tsx
git commit -m "feat: lead Home page with the mascot hero"
```

---

## Task 16: Assemble the Dashboard page

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Create: `src/app/dashboard/page.test.tsx`

**Interfaces:**
- Consumes: `MascotCompanion` (small size) from `@/components/mascot/MascotCompanion`; `MilestonePath` from `@/components/MilestonePath` (replaces `MilestoneProgressBar` as the primary view)

- [ ] **Step 1: Write the failing test**

```tsx
// src/app/dashboard/page.test.tsx
import { render, screen } from "@testing-library/react";
import DashboardPage from "./page";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [] }),
}));

describe("DashboardPage", () => {
  it("renders a mini mascot status indicator in a header strip above the heatmap", async () => {
    render(<DashboardPage />);
    const sprite = await screen.findByTestId("mascot-sprite");
    const heading = screen.getByText("Consistency");
    expect(sprite.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/app/dashboard/page.test.tsx`
Expected: FAIL — no `mascot-sprite` rendered on the dashboard yet.

- [ ] **Step 3: Rewrite dashboard/page.tsx**

```tsx
// src/app/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { HeatmapGrid } from "@/components/HeatmapGrid";
import { MilestonePath } from "@/components/MilestonePath";
import { PointsTrendChart, type DailyPoints } from "@/components/PointsTrendChart";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { computeMilestoneProgress } from "@/lib/gamification/milestones";
import type { Habit, HabitCheckIn, Milestone } from "@/lib/types";

export default function DashboardPage() {
  const [checkIns, setCheckIns] = useState<HabitCheckIn[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [habitsById, setHabitsById] = useState<Record<string, Habit>>({});

  useEffect(() => {
    async function load() {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const [checkInsSnap, milestonesSnap, habitsSnap] = await Promise.all([
        getDocs(collection(db, "checkIns")),
        getDocs(collection(db, "milestones")),
        getDocs(collection(db, "habits")),
      ]);

      setCheckIns(checkInsSnap.docs.map((d) => d.data() as HabitCheckIn));
      setMilestones(milestonesSnap.docs.map((d) => d.data() as Milestone));

      const byId: Record<string, Habit> = {};
      habitsSnap.docs.forEach((d) => {
        const habit = d.data() as Habit;
        byId[habit.id] = habit;
      });
      setHabitsById(byId);
    }
    load();
  }, []);

  const today = new Date();
  const yearAgo = new Date();
  yearAgo.setFullYear(today.getFullYear() - 1);

  const pointsByDate: Record<string, number> = {};
  checkIns
    .filter((c) => c.completed)
    .forEach((c) => {
      const habit = habitsById[c.habitId];
      if (!habit) return;
      pointsByDate[c.date] = (pointsByDate[c.date] ?? 0) + habit.pointValue;
    });
  const trendData: DailyPoints[] = Object.entries(pointsByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, points]) => ({ date, points }));

  return (
    <main className="max-w-2xl mx-auto p-6 flex flex-col gap-8">
      <section className="flex items-center gap-3">
        <MascotCompanion stage="cub" mood="content" size={48} />
        <span className="text-sm text-gray-500">Kovu is watching your progress</span>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Consistency</h2>
        <HeatmapGrid checkIns={checkIns} startDate={yearAgo} endDate={today} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Milestones</h2>
        {milestones.map((m) => {
          const progress = computeMilestoneProgress(m, habitsById);
          return (
            <MilestonePath
              key={m.id}
              name={m.name}
              currentStreak={progress.currentStreak}
              targetStreak={progress.targetStreak}
            />
          );
        })}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Points over time</h2>
        <PointsTrendChart data={trendData} />
      </section>
    </main>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/app/dashboard/page.test.tsx`
Expected: PASS

- [ ] **Step 5: Run the full test suite**

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/dashboard/page.tsx src/app/dashboard/page.test.tsx
git commit -m "feat: assemble Dashboard with mini mascot and MilestonePath"
```

---

## Self-Review Notes

- **Spec coverage:** §1 tokens → Task 1/2. §2 mascot behavior (stages/moods/compassionate-failure/category tint/placement/level-up) → Tasks 6/7/15/16 (category-tint badge on the sprite itself was scoped in the spec as "small accessory... orbiting the sprite" — deferred detail: Task 7's `MascotCompanion` doesn't yet render the neglected-category badge because `mascotState.neglectedCategory()` needs a `Habit[]` the page-level components don't currently thread down to the mascot; flagging this as a follow-up wiring task rather than inventing a data path outside this plan's page-assembly tasks). §3 raster rendering → Tasks 4/5/6. §4 components → Tasks 8-14. §5 feedback moments → Tasks 9/10 (check-in), 13 (streak tiers via flame icon), 7 (level-up). §6 pages → Tasks 15/16. §7 testing → woven into every task.
- **Placeholder scan:** no TBD/TODO strings; the one deferred item (category-tint badge wiring) is called out explicitly above with the reason, not left silent.
- **Type consistency:** `MascotSpriteProps`, `SpriteSheetMeta`, `CategoryId` usage checked consistent across Tasks 4, 6, 7, 2.
- **Scope:** single cohesive subsystem (visual/rendering layer); no independent subsystem was folded in — bonus tasks/rewards layer correctly stayed out (tracked separately per the spec's "Out of scope").

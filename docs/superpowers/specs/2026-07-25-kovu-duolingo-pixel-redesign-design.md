# Kovu UI Redesign: Duolingo-Feel, SNES Pixel-Art Design System

## Goal

Redesign Kovu's UI to feel as playful and gamified as Duolingo — bright feedback,
clear progress visualization, constant mascot presence — expressed through an
SNES/Lion-King-era pixel-art visual language rather than Duolingo's own flat
vector style. Full design system, applied across the whole app.

This work continues on the existing `worktree-kovu-visual-mascot-redesign`
branch, which already has a savanna color palette, `PixelButton`/`PixelCard`/
`PixelCheckbox` primitives, and a first-pass SVG dot-grid mascot
(`MascotSprite`, `MascotCompanion`, `lionPixelArt.ts`, `mascotState.ts`). This
spec extends that foundation into a complete system and replaces the mascot's
rendering approach (see §3).

## 1. Visual language (tokens)

Extend the existing `--kovu-*` palette (gold/burnt/green/dusk/navy/bone/amber);
don't replace it.

- **Category colors**: 9 accent hues, one per habit category. A desaturated
  variant of each is used for the "neglected category" tint so it reads as
  *dim*, not alarming.
- **Semantic feedback colors**: success-green (check-in), gold (milestone /
  level-up), soft red reserved exclusively for "streak at risk" — never used
  punitively.
- **Type scale**: Press Start 2P stays for chrome — buttons, labels, short
  headers — paired with a readable rounded-sans body face for habit names,
  descriptions, and dates. Pixel font everywhere would hurt legibility and
  accessibility; Duolingo's actual trick is playful chrome + readable content.
  Self-hosted font file (not a Google Fonts CDN call), so the bitmap font
  keeps working under the existing PWA/Serwist offline support.
- **Spacing / borders**: 4px-grid spacing. The existing `pixel-border` motif
  (solid border + hard offset shadow, no blur) is the one card/button border
  style, replacing native `rounded-lg` borders throughout.
- **Motion**: `steps()` keyframe animation (already used for the mascot)
  becomes the house animation style everywhere — buttons, progress bars,
  confetti, mascot — so the whole app reads as one consistent "game engine,"
  not smooth CSS easing bolted onto pixel art.

**Implementation**: all of the above extends `globals.css`'s existing
`@theme` block and the `--kovu-*` custom properties already there — new
category/semantic color variables, the bitmap font `@font-face`, and
pixel border/shadow utility classes alongside the existing `pixel-border`
rules. No new styling system introduced.

## 2. Mascot system — "Kovu"

**Stages** (permanent, driven by points/level, never regresses): Cub → Young
Lion → Maned Adult. Each stage is a distinct sprite sheet, mapped to the
existing level thresholds in the gamification data (`stageForLevel` in
`mascotState.ts`).

**Moods** (temporary, driven by overall streak health, recovers quickly):
- *Energetic* — idle bounce, tail flick, occasional playful pounce animation
- *Content* — default calm idle
- *Sleepy / low-energy* — slower blink, lying down

**Mood display**: shown through animation, not a text label — no
`MOOD: CONTENT` string anywhere. The existing `MascotCompanion` tap-to-reveal
thought bubble stays, but swaps its emoji for a small pixel icon per mood
(Pokémon-style status bubble), consistent with the rest of the pixel-art
language.

**Compassionate-failure rule**: a rough patch is always framed as the mascot
"resting," never as sick or sad. This applies to any copy, animation, or state
name touching mood — not just the mascot sprite itself.

**Category tint**: a small accessory or color-fleck (e.g. a subtly tinted paw,
or a tiny icon orbiting the sprite) flags the most-neglected of the 9
categories. Informational nudge, not a scold — never a wash over the whole
sprite.

**Placement**: large detailed hero sprite (bigger canvas, full idle
behaviors) at the top of the Home page; a small simplified version
(icon-scale, same sheets, smaller frame) docked in a corner/header on other
screens (Dashboard, etc.) as an always-present status glance.

**Level-up moment**: when stage advances, a one-time transformation-flash
celebration (distinct from routine check-in confetti) — sprite plays its
level-up frames, brief Press-Start banner ("Kovu is now a Young Lion!").

## 3. Mascot rendering — raster sprite sheets

Replaces the current SVG dot-grid approach (`MascotSprite.tsx` /
`lionPixelArt.ts`) with authored PNG sprite sheets — the authentic way
retro-styled web games do it: crisp at any zoom via `image-rendering:
pixelated`, animated with CSS `steps()`, mood/stage swaps are just swapping
which sheet plays.

**Sheet plan**: 3 stages × 3 moods, each with:
- idle loop (2-4 frames)
- reaction burst for check-ins (cheer/pounce, 3-5 frames)

Plus one level-up transformation-flash sequence per stage transition (2
transitions: Cub→Young Lion, Young Lion→Maned Adult).

**Art source**: frames generated via AI image generation prompted for
SNES-style pixel art, then cleaned up and quantized to the existing savanna
palette and a fixed pixel grid before packing into sheets, to guarantee
crisp edges and on-palette consistency with the rest of the system.

**Asset storage**: generated PNGs live under
`public/sprites/kovu/{stage}/{mood}/`, assembled into sheets from there.

**Implementation**: `MascotSprite` swaps from rendering SVG `<rect>` dots to
rendering a `background-image` sprite sheet with `steps(N)` background-position
animation and `image-rendering: pixelated`, driven by `stage`/`mood` props.
`mascotState.ts`'s stage/mood/neglected-category logic is unchanged — it
already computes purely from points, level, streak, and category check-in
recency, all already tracked. No new backend or Firestore fields needed;
only the rendering layer changes.

## 4. Component system

**New components**:
- `MascotSprite` — reworked per §3 to render sprite sheets instead of SVG dots
- `PixelButton`, `PixelCard` — existing primitives, `PixelCard` extended to
  wrap `HabitCard` and `TaskList` items
- `MilestonePath` — new component, replaces/extends `MilestoneProgressBar`:
  - **Primary path** (Dashboard milestones section): a horizontal pixel path
    — a dotted trail of savanna tile "steps" (grass tiles → watering hole →
    acacia-tree checkpoint icons) leading to a milestone flag/badge, with a
    small Kovu-paw marker at the current position. Duolingo's skill-path
    metaphor, skinned as a savanna trail instead of abstract nodes.
  - **Compact variant** (inline/secondary views): the simpler chunky
    segmented pixel progress bar (Duolingo-style discrete chunks, not a
    smooth gradient).
- `CheckInBurst` — new component, the particle + "+N pts" pop effect
  described in §5

**Re-themed, not rewritten** (props/CSS changes only — internal logic and
data flow untouched):
- `HeatmapGrid` (streak calendar) — recolored to the savanna palette,
  hard-edged square cells, replacing the default GitHub-green
- `PointsTrendChart` — keeps recharts (no library swap; it supports custom
  axis/tooltip styling), re-skinned with pixel-style axes and a pixel-font
  tooltip treatment
- `StreakCalendar` — palette/border pass consistent with `HeatmapGrid`
- `HabitCard` → wrapped in `PixelCard` + existing paw-check button + streak
  shown as a small flame pixel-icon (not emoji)
- `TaskList` → existing `PixelCheckbox` + `PixelCard` wrapper

## 5. Gamification feedback moments

Four distinct tiers, tuned so severity of visual response matches
significance of the event — and so a missed day never reads as punishment:

1. **Check-in** (existing pattern, refined): tapping "check in" triggers
   Kovu's cheer/pounce reaction frames, a small pixel-burst — a handful of
   square "particles" in savanna colors, not soft rounded confetti, to stay
   in the pixel-art language — and a floating "+N pts" pixel-font pop that
   rises and fades.
2. **Streak milestone** (7-day, 30-day, etc.): bigger celebration — a
   screen-edge pixel-sparkle flash plus Kovu's flame streak-icon visually
   "leveling up" (bigger/brighter flame sprite at higher streak tiers).
3. **Level-up** (mascot stage evolution): the dedicated transformation-flash
   moment from §2 — the sprite sheet swaps from old stage to new stage on
   screen. Rarest, deserves the most weight.
4. **Missed day**: intentionally quiet. No animation, no color change beyond
   Kovu's mood dipping to "resting" (§2's compassionate-failure rule). No
   punitive visual language anywhere in the system.

## 6. Pages

Both pages keep their current data-fetching logic untouched — this is a
visual/component-layer redesign, not a rearchitecture of data flow.

- **Home** (`src/app/page.tsx`): Kovu hero sprite + mood/stage status at the
  top, as the emotional entry point → "Today's habits" as `HabitCard`s in the
  new pixel style → one-off tasks below. Same structure as today, re-skinned
  and reordered to lead with the mascot.
- **Dashboard** (`src/app/dashboard/page.tsx`): mini Kovu status indicator in
  a header strip → consistency heatmap re-themed to the savanna palette
  (replacing the default GitHub-green) → Milestones as the primary savanna
  trail path visualization (§4) → points-over-time chart re-skinned with
  pixel-style axis/tooltip treatment.

## 7. Testing

- **Pure logic** (mood/stage computation from points + streak in
  `mascotState.ts`) — unit tests, following the existing pattern in
  `src/lib/gamification/*.test.ts`.
- **Visual components** (`MascotSprite`, `MilestonePath`, `CheckInBurst`,
  re-themed `HeatmapGrid`/`PointsTrendChart`) — basic render smoke tests
  asserting on stage/mood/variant class names, frame/sheet selection, and
  ARIA labels, consistent with current coverage. Not pixel-perfect
  rendering assertions.

## Out of scope

- No changes to Firestore data model, gamification point/streak logic, or
  check-in flow — this is a visual/rendering layer change only.
- No new pages or navigation changes.
- No game-engine/canvas runtime — sprite sheets are plain CSS/DOM, no WebGL.
- Bonus/time-limited tasks, a rotating daily-boosted habit, and any unified
  rewards layer are new gamification mechanics, not a re-skin — tracked as a
  separate follow-up spec, not part of this design.

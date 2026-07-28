# Kovu neglected-category badge — design

Date: 2026-07-28

## Background

The 2026-07-25 Duolingo-pixel-redesign work
(`docs/superpowers/specs/2026-07-25-kovu-duolingo-pixel-redesign-design.md`,
§2 "Mascot system") built a complete "neglected category" tint/badge
subsystem that was never wired into any rendered UI:

- `neglectedCategory(habits: Habit[]): CategoryId | null` in
  `src/lib/mascot/mascotState.ts` — computes which of the 9 habit categories
  has the lowest total current streak.
- `CATEGORY_COLORS` and `dimCategoryColor(hex)` in
  `src/lib/design/categoryColors.ts` — blends a category color 55% toward
  the bone background so a tint reads as dim/quiet, not alarming.
- 9 `--kovu-cat-*` CSS custom properties in `src/app/globals.css` (only
  `--kovu-cat-learning` is currently used, as a `MilestonePath` checkpoint
  color).

Spec §2 requirement: "Category tint: a small accessory or color-fleck ...
flags the most-neglected of the 9 categories. Informational nudge, not a
scold — never a wash over the whole sprite."

This design closes that gap: render the badge, wire real `Habit[]` data to
compute it.

## Explicit non-goals

Home's `page.tsx` and Dashboard's `dashboard/page.tsx` currently hardcode
`stage="cub" mood="content"` on `MascotCompanion` instead of deriving them
from real gamification data. Fixing that placeholder is **out of scope**
for this design — it was scoped out during brainstorming to keep this
change small and focused on the badge alone. `stage`/`mood` continue to be
passed in exactly as they are today.

## Component: `NeglectedCategoryBadge`

New file: `src/components/mascot/NeglectedCategoryBadge.tsx`.

```ts
interface NeglectedCategoryBadgeProps {
  categoryId: CategoryId | null;
}
```

- Renders `null` when `categoryId` is `null` (no habits yet, or none
  computable).
- Otherwise renders a small pixel-glyph SVG, reusing the dot-grid technique
  already used by `MoodIcon` (`src/components/mascot/moodIcons.tsx`) —
  same `viewBox`, `shapeRendering="crispEdges"`, `<rect>` dots — for visual
  consistency with the existing mood bubble icon.
- Color: `dimCategoryColor(CATEGORY_COLORS[categoryId])`, computed inline
  (both helpers already exist and are pure functions).
- No visible text anywhere. Accessibility via `aria-label`, e.g.
  `"${categoryName} could use some attention."` (category display name
  from `CATEGORY_SEED`), consistent with the mascot sprite's own
  `aria-label` pattern (`MascotSprite.tsx`) and the compassionate-failure
  rule (never "neglected"/"failing" wording — always a gentle nudge).
- `data-testid="neglected-category-badge"` and `data-category={categoryId}`
  for test hooks, matching existing conventions (`data-testid="mood-icon"`,
  `data-mood={mood}` on `MoodIcon`).

**Positioning & motion**: absolutely positioned within `.mascot-companion`
(already `position: relative` in `globals.css`), anchored at a fixed
corner offset (mirroring `.mascot-thought-bubble`'s `top: -6px; right:
-10px` pattern) as the animation's center point. A new CSS `@keyframes
badge-orbit` rule in `globals.css` drifts the badge through a small
circular path (a few px radius) around that anchor, `infinite`, on its own
timing — independent of the sprite's `sprite-play` idle/reaction
animation so the two never visually fight. `z-index` above the sprite,
below the thought bubble/level-up banner (matches existing bubble/banner
`z-index: 2` precedent — badge sits at `z-index: 1`).

## Wiring into `MascotCompanion`

`MascotCompanion` (`src/components/mascot/MascotCompanion.tsx`) gains one
new optional prop:

```ts
interface MascotCompanionProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
  justLeveledUp?: boolean;
  neglectedCategory?: CategoryId | null; // new
}
```

Defaults to `undefined`/absent → badge renders nothing (`NeglectedCategoryBadge`
treats `undefined` the same as `null`). `MascotCompanion` renders
`<NeglectedCategoryBadge categoryId={neglectedCategory ?? null} />`
alongside the existing `MascotSprite`, thought bubble, and level-up banner,
inside the same `.mascot-companion` wrapper div.

`MascotCompanion` receives the already-computed `CategoryId | null` — it
does not take a raw `Habit[]` prop and does not call `neglectedCategory()`
itself. This matches how `stage`/`mood` already arrive pre-computed rather
than as raw data, keeping the component decoupled from habit-shaped data.

## Wiring into pages

Both `Home` (`src/app/page.tsx`) and `Dashboard`
(`src/app/dashboard/page.tsx`) render a `MascotCompanion` and both need a
`Habit[]` fetch to compute the badge. Each page follows its own existing
per-page Firestore pattern (no shared hook is introduced — the codebase
has no shared data-fetching hooks anywhere today, and this feature doesn't
warrant introducing one):

- **`dashboard/page.tsx`** already fetches `habits` (into `habitsById`) for
  milestone progress. Add `const neglected = neglectedCategory(Object.values(habitsById))`
  computed alongside the existing `trendData` derivation, and pass
  `neglectedCategory={neglected}` to its `MascotCompanion`.
- **`page.tsx`** (Home) currently fetches no data. Add a new `Habit[]`
  state + `useEffect`, mirroring the fetch pattern already used in
  `HabitList.tsx` (`ensureAnonymousAuth()` then
  `getDocs(collection(db, "habits"))`), and pass the computed
  `neglectedCategory(habits)` result into its `MascotCompanion`. This is
  a second, independent fetch of the same `habits` collection — accepted
  as consistent with the codebase's existing per-component fetch pattern
  (`HabitList.tsx` and `dashboard/page.tsx` already each fetch habits
  independently); introducing a shared hook to de-duplicate this was
  explicitly scoped out during brainstorming to keep this change small.

Badge appears on **both** the Home hero mascot and the Dashboard corner
mascot, since both pages already render a `MascotCompanion` and both will
have `Habit[]` in hand.

## Compassionate-failure rule

No copy, aria-label, or visual treatment introduced here uses "neglected,"
"failing," "worst," or similar shaming language — the aria-label is framed
as a gentle nudge ("could use some attention"), and the badge itself is a
small secondary color glyph, never a wash over the sprite, consistent with
the spec's existing rule.

## Testing

- `NeglectedCategoryBadge.test.tsx`: renders `null` (no DOM output) when
  `categoryId` is `null`; renders the glyph with correct `aria-label` and
  `data-category` when a `CategoryId` is passed; color matches
  `dimCategoryColor(CATEGORY_COLORS[categoryId])` for a couple of sample
  categories.
- `MascotCompanion.test.tsx`: passing `neglectedCategory` renders the
  badge; omitting it (or passing `null`) does not.
- `page.test.tsx` (Home) / `dashboard/page.test.tsx`: mock Firestore
  `habits` fixture with a clear lowest-streak category, assert the
  resulting `MascotCompanion` receives the expected `neglectedCategory`
  prop/renders the badge for that category.

## Out of scope (explicitly)

- Deriving real `stage`/`mood` from gamification data on Home/Dashboard
  (the current hardcoded placeholder stays as-is).
- A shared habit-fetching hook — each page keeps its own independent
  Firestore fetch, per existing codebase convention.
- Tap-to-reveal category name UI — the badge is `aria-label`-only, no
  visible text, ever.

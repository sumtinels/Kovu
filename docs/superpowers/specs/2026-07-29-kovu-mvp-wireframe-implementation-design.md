# Kovu MVP wireframe implementation — design

Date: 2026-07-29

## Background

The user commissioned a standalone HTML/React wireframe prototype
(`Kovu Prototype - Standalone.html`) as a layout/interaction reference —
4 tabs (Home / Streak / Kovu / Add), emoji used explicitly as icon
placeholders, no persistence. The real Next.js app is **not** a blank
scaffold: it already has 5 routes (`/`, `/tasks`, `/dashboard`, `/profile`,
`/settings`), a genuinely richer 9-category data model, real Firestore
persistence, tested gamification logic, and non-emoji pixel-art mascot
sprites — in several respects more advanced than the wireframe.

This design reconciles the wireframe against the existing app to reach a
usable MVP: real per-habit icons, a way to actually add a habit (currently
impossible in the UI — only one-off tasks can be added), a live mascot
that reflects real progress instead of a hardcoded placeholder, and a
dedicated mascot/level-up screen. Existing screens, nav structure, and
routes are kept; nothing here is a rebuild.

## Explicit non-goals

- `BottomNav`'s emoji tab glyphs — untouched.
- `/settings` — stays a stub.
- `/profile` heatmap styling — untouched.
- A shared habit-fetching hook to de-duplicate the repeated
  `getDocs(collection(db, "habits"))` calls across pages — each page keeps
  its own independent fetch, per existing codebase convention (see the
  2026-07-28 neglected-category-badge design, which made the same call).
- Reminders (`Habit.reminderTime`) — field already exists and is untouched;
  no reminder UI is added or changed here.

## 1. Data model: `icon` field on `Habit`

`src/lib/types.ts` — add one field:

```ts
export interface Habit {
  id: string;
  categoryId: CategoryId;
  name: string;
  icon: string; // emoji, e.g. "💧" — placeholder art system for MVP
  kind: HabitKind;
  pointValue: number;
  reminderTime: string | null;
  currentStreak: number;
  longestStreak: number;
  createdAt: string;
}
```

`CreateHabitInput` in `src/lib/firestore/habits.ts` gains `icon: string`,
and `createHabit()` copies it onto the created `Habit` exactly like the
other fields. No migration path needed — this is a pre-launch app with no
real user data yet (only seed/dev data).

## 2. Add Habit — segmented toggle on `/tasks`

`src/app/tasks/page.tsx` gains a two-option segmented control ("Task" /
"Habit") above the existing form, using `PixelButton`-style toggle buttons
consistent with the app's pixel chrome. State: `const [mode, setMode] =
useState<"task" | "habit">("task")`. "Task" mode renders the existing
`AddTaskForm` unchanged. "Habit" mode renders a new `AddHabitForm`.

### `AddHabitForm` (new: `src/components/AddHabitForm.tsx`)

Mirrors `AddTaskForm`'s structure and conventions (uncontrolled-ish local
state, `aria-label`s on every input, inline `role="alert"` error, calls a
single `onSubmit` prop rather than importing Firestore directly):

```ts
interface AddHabitFormProps {
  onSubmit: (input: CreateHabitInput) => void;
}
```

Fields:
- **Name** — text input, `aria-label="Habit name"`.
- **Icon** — a grid of emoji buttons (reusing the wireframe's `EMOJIS`
  list: 💧📖🧘🌱🚶😴🍎✍️🏋️🎨, extendable later), each an `aria-label`'d
  `<button type="button">` toggling selection; selected one gets a visual
  selected state (border/background swap, matching `pxl-btn` selected
  pattern from the wireframe). Defaults to the first emoji so submission
  never has an empty icon.
- **Category** — `<select aria-label="Category">` from `CATEGORY_SEED`
  (the real 9 categories — health, learning, workflow, hygiene,
  mental_health, spirituality, relationships, career_outreach, projects),
  not the wireframe's placeholder 6. No "no category" option — habits
  always belong to a category (unlike tasks, per the existing type).
- **Kind** — radio/segmented `positive` / `avoidance` (`HabitKind`),
  `aria-label="Habit kind"`. Defaults to `positive`.
- **Point value** — `<input type="number" aria-label="Point value">`,
  defaults to `10`, min `1`.
- Submit button: "Add habit". On submit, validates name is non-empty
  (same pattern as `AddTaskForm`), builds a `CreateHabitInput` with
  `reminderTime: null` (reminders out of scope here), calls `onSubmit`,
  resets the name field.

`TasksPage` wires `AddHabitForm`'s `onSubmit` to `createHabit()` from
`src/lib/firestore/habits.ts`, following the same call pattern
`AddTaskForm`'s consumer already uses for `createTaskItem`.

## 3. `HabitCard` gains an icon box + category chip

`src/components/HabitCard.tsx` currently renders only name + streak. Add,
matching the wireframe's card layout:

- A small square icon box to the left of the text column: the habit's
  `icon` emoji centered on a background of `CATEGORY_COLORS[habit.categoryId]`
  (from `src/lib/design/categoryColors.ts`, already exists), with the same
  `pixel-border-sm`-style border used elsewhere.
- A category name chip (small pixel-font label, category's color as
  background) next to the streak line, using `CATEGORY_SEED` to resolve
  the display name from `habit.categoryId`.

`PawCheckButton` and `StreakFlameIcon` usage is unchanged. No new props on
`HabitCard` — everything needed (`icon`, `categoryId`) is already on the
`Habit` object it receives.

## 4. Fix: mascot stage/mood are hardcoded, not live

`src/app/page.tsx` and `src/app/dashboard/page.tsx` both currently pass
`stage="cub" mood="content"` as literal hardcoded values to
`MascotCompanion`, even though `stageForLevel(overallLevel)` and
`moodForHabits(habits)` (`src/lib/mascot/mascotState.ts`) already exist and
are already tested — they're just never called from a page. Since this app
is about to be used for real, the mascot must reflect actual progress.

Both pages add a `UserProgress` fetch via the existing
`getUserProgress()` (`src/lib/firestore/userProgress.ts`), alongside their
existing `habits` fetch, and compute:

```ts
const stage = stageForLevel(userProgress.overallLevel);
const mood = moodForHabits(habits);
```

passed into `MascotCompanion` in place of the hardcoded literals. This
mirrors the fetch pattern already established in these files (Promise
sequencing/`useEffect`, per-page independent fetches — no shared hook, per
the non-goals above).

## 5. New dedicated mascot screen — `/kovu`

New route `src/app/kovu/page.tsx`. Full-screen layout: large
`MascotSprite` (bigger `size` than the Home hero, e.g. 256), stage label,
current overall level, total points (from the same `UserProgress` fetch
pattern as §4), and a level-up celebration state.

**Level-up detection**: on mount, compare `userProgress.overallLevel`
against a value stored in `localStorage` under key `kovu:lastSeenLevel`.
If the fetched level is higher (or the key is absent, treated as level 1
baseline — not a level-up on first-ever visit), render the celebration
state; then write the new level back to `localStorage`. This reuses the
existing `justLeveledUp` prop and `LEVEL_UP_SPRITE_SHEETS` /
level-up-banner rendering path already built into `MascotCompanion` —
promoted here to fill the whole screen (larger sprite size, banner
centered) rather than the small inline banner used on Home/Dashboard.

**Entry point**: Home (`page.tsx`) gets a "View Kovu →" link/button
rendered under the mascot hero section, navigating to `/kovu`. The
mascot's existing tap-to-show-thought-bubble behavior (`MascotCompanion`'s
`onTap` → `MoodIcon` bubble) is unchanged — the new link is a separate,
explicit affordance, not a repurposing of the tap gesture.

## Testing

- `AddHabitForm.test.tsx`: renders all fields; selecting an icon updates
  selection state; submitting without a name shows no call (or the same
  empty-name guard pattern as `AddTaskForm.test.tsx`); submitting with
  valid fields calls `onSubmit` with the expected `CreateHabitInput`
  (including the selected icon, category, kind, point value).
- `tasks/page.test.tsx`: extend existing tests — toggling to "Habit" mode
  shows `AddHabitForm` and hides `AddTaskForm`, and vice versa; submitting
  a habit calls `createHabit` (mocked) with the right shape.
- `HabitCard.test.tsx`: extend — icon box renders the habit's emoji on the
  correct category color; category chip shows the correct display name.
- `page.test.tsx` (Home) / `dashboard/page.test.tsx`: extend — mock
  `getUserProgress` and `habits` fixtures, assert `MascotCompanion`
  receives `stage`/`mood` computed via `stageForLevel`/`moodForHabits`
  rather than hardcoded literals.
- New `kovu/page.test.tsx`: renders sprite/level/points from mocked
  `UserProgress`; with a mocked `localStorage` lastSeenLevel lower than
  fetched level, renders the level-up celebration state; with it equal or
  absent-then-set, does not.
- `firestore/habits.test.ts` (if one exists) or inline coverage: `createHabit`
  round-trips the `icon` field.

## Out of scope (explicitly, restated)

- `BottomNav` emoji glyphs, `/settings`, `/profile` heatmap styling.
- A shared habit/user-progress fetching hook.
- Reminder UI for habits.
- Any change to `AddTaskForm`, `checkInHabit`, `checkOutHabit`, or the
  gamification calculation modules — this design only wires existing,
  already-tested logic into previously-hardcoded call sites and adds the
  net-new Add Habit / icon / mascot-screen surface.

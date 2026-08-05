# Quest Architecture — Design

## Problem

Today, `/habits` shows every habit as one flat checklist. There's no way to group habits into the chapters of a day (Morning Ritual, Deep Work, Reflect, etc.) or see progress on a chapter at a glance. This design adds that grouping — "Quests" — as the new home-screen experience.

This is the first of two planned slices. A follow-up (not in this spec) will replace the placeholder habits seeded here with the full real checklist content (vocal tea, oil pull, journaling questions, etc.).

## Data model

### New `Quest` type

```ts
export type QuestId =
  | "morning_ritual"
  | "train_body"
  | "learn"
  | "deep_work"
  | "grow_brand"
  | "advance_career"
  | "reflect_reset";

export interface Quest {
  id: QuestId;
  name: string;
  glyph: string; // emoji
  order: number; // display order, 0-indexed
}
```

Seeded as a fixed constant list (`src/lib/seed/quests.ts`), the same pattern as `CATEGORY_SEED` in `src/lib/seed/categories.ts`. Not user-editable in this slice.

Seed values:

| id | name | glyph | order |
|---|---|---|---|
| morning_ritual | Morning Ritual | 🌅 | 0 |
| train_body | Train Body | 💪 | 1 |
| learn | Learn | 🧠 | 2 |
| deep_work | Deep Work | ⚒️ | 3 |
| grow_brand | Grow Your Brand | 📣 | 4 |
| advance_career | Advance Your Career | 🎤 | 5 |
| reflect_reset | Reflect & Reset | 🌙 | 6 |

### `Habit` gains `questId`

```ts
export interface Habit {
  // ...existing fields unchanged...
  questId: QuestId | null; // new, additive
}
```

- Additive and optional-by-value: existing habits in Firestore have no `questId` field; reads must treat `undefined` the same as `null` (unassigned — shows only in `/habits`, not in any quest card).
- `CreateHabitInput` (in `src/lib/firestore/habits.ts`) gains `questId: QuestId | null`.
- No changes to `categoryId`, `CategoryId`, or anything in `src/lib/gamification/*` — mascot neglect logic, points, streaks, milestones all keep working exactly as they do today.

### No new completion-tracking collection

A quest's daily progress is derived, not stored: for a given quest, `checkedInCount / totalHabitsInQuest` using today's `checkIns` the same way `/habits` already does. No bonus XP, no "quest completed today" record — explicitly out of scope for this slice (see below).

## UI

### `/dashboard` becomes the Quest view

Replaces the current milestones+chart dashboard. Renders the 7 quests (from the seed list, in `order`) as a vertical list of cards:

- Each card shows: glyph, name, and a circular progress ring (`checkedInCount / totalHabitsInQuest` for today; 0/0 renders as an empty ring, not 100%).
- Tapping a card expands it inline (accordion — expanding one collapses any other open card) to reveal that quest's habits, reusing the existing habit-row/check-in UI from `HabitList`/`HabitCard` rather than building a new component.
- A quest with zero assigned habits still renders (empty ring) so newly-seeded quests are visible before habits are added — but is not expandable (no content to show).

### `/progress` — new page

Gets exactly what `/dashboard` has today: the `MilestonePath` list and `PointsTrendChart`, moved verbatim (component reuse, just relocated page). No behavior changes to milestones or points logic.

`Dashboard` keeps its existing tab position and label in `BottomNav`; only its page content changes (flat milestones/chart → quest cards). `Progress` is a new tab inserted right after `Habits`:

```
Home | Habits | Progress | Dashboard | Kovu | Profile | Settings
```

### `/habits` — unchanged

Stays the flat, all-habits checklist exactly as it is today. Serves as the "everything" view and the only place habits with `questId: null` are check-in-able.

## Seeding

Ship with 1–2 placeholder habits per quest so the ring/expand/collapse behavior is exercisable end to end, created via the existing `createHabit()`. Example (illustrative, not final copy):

- Morning Ritual: "Drink water", "Make bed"
- Train Body: "Workout"
- Learn: "Read/listen 20 min"
- Deep Work: "Focus block"
- Grow Your Brand: "Post or outreach"
- Advance Your Career: "Audition/rehearse/job search"
- Reflect & Reset: "Journal"

This is a temporary placeholder set. The real checklist content from the user's full paste (Hydrate/Spiritual/Voice/Hygiene/Environment/Mind/Body/Recovery/Presence sub-groups, Sunday Reset, Meal Prep, etc.) is explicitly deferred to a follow-up spec.

## Explicitly out of scope for this slice

- Per-quest completion bonus XP (e.g. "+100 XP" for finishing Morning Ritual). Would require a new daily-completion-tracking record; deferred.
- "Choose one of N" habit/quest semantics (e.g. Deep Work's "pick ONE project"). Deferred — every quest uses the same "all assigned habits" completion rule.
- Retiring or renaming the 9 existing categories, or the "Suggested KOVU Categories" color/XP table from the paste.
- Sunday Reset / weekly review flow and Sunday Meal Prep checklist.
- The full real habit checklist content — follow-up spec.

## Testing

- Unit tests for the new derived progress calculation (checked-in/total per quest, including 0/0 and unassigned-habit cases).
- Component test for the dashboard quest-card accordion (expand one collapses others).
- Existing `dashboard/page.test.tsx` moves/adapts to `progress/page.test.tsx`; a new `dashboard/page.test.tsx` covers the quest view.
- `habits/page.test.tsx` unaffected.

# Kovu: Bonus Tasks & Daily Boosted Habit

## Goal

Add two new gamification mechanics on top of the existing points/streak/milestone
system:

1. **Bonus tasks** — one-off tasks (`src/lib/firestore/tasks.ts`,
   `src/components/TaskList.tsx`) can optionally be marked as time-limited
   "bonus" challenges that award extra points if completed before a deadline.
2. **Daily boosted habit** — each day, one of the user's recurring habits is
   selected to earn double points for that day's check-in, weighted toward
   habits that have been neglected.

This is a **data-model and logic change**, deliberately separate from the
concurrent visual/pixel-art redesign
(`docs/superpowers/specs/2026-07-25-kovu-duolingo-pixel-redesign-design.md`
on the `worktree-kovu-visual-mascot-redesign` branch). That spec's component
vocabulary (`PixelCard`, `MilestonePath`, `CheckInBurst`, `HabitCard`) is the
eventual presentation layer for what this spec builds, but no visual/styling
decisions are made here — this spec only guarantees the underlying data
(`bonus`, `deadline`, `bonusPoints`, today's `boostedHabitId`) exists to
render against.

**Relationship between the two new mechanics and milestones**: bonus tasks
and the boosted habit share one mechanism — both are just extra points fed
into the existing `applyCheckInPoints`/`UserProgress` machinery — but they
remain functionally independent of each other and of milestones. There is no
new unified "rewards ledger" abstraction; milestones (`milestones.ts`,
`checkInFlow.ts`'s badge-awarding loop) are untouched.

## 1. Data model changes

`TaskItem` (`src/lib/types.ts`) gains optional fields. Absent/`false` for
today's plain tasks — fully backward compatible:

```ts
export interface TaskItem {
  id: string;
  categoryId: CategoryId | null;
  name: string;
  done: boolean;
  createdAt: string;
  bonus?: boolean;
  difficulty?: "small" | "medium" | "large" | null;
  deadline?: string | null;    // ISO datetime
  bonusPoints?: number | null; // computed once at creation, stored — not recomputed later
}
```

New Firestore collection `dailyBoosts`, one document per calendar date:

```ts
export interface DailyBoost {
  date: string;      // "YYYY-MM-DD"
  habitId: string;
}
```

## 2. Bonus task point formula

New pure-logic module `src/lib/gamification/bonusTasks.ts`, following the
existing pattern of `points.ts`/`streak.ts`/`milestones.ts`:

- `DIFFICULTY_BASE_POINTS: Record<"small" | "medium" | "large", number>` —
  starting values `{ small: 10, medium: 25, large: 50 }`, tunable constants.
- `deadlineBonusPoints(createdAt: string, deadline: string): number` — scales
  with how far out the deadline is (points per day remaining, capped at a
  fixed maximum) so a 5-day bonus task is worth more than a 2-hour one,
  without letting a far-future deadline runaway unbounded.
- `computeBonusPoints(difficulty, createdAt, deadline): number` — the two
  components summed: `DIFFICULTY_BASE_POINTS[difficulty] +
  deadlineBonusPoints(createdAt, deadline)`. Called once at task creation;
  the result is stored on `TaskItem.bonusPoints` so later tuning of the
  constants doesn't retroactively change the value of an in-flight task.
- `isBonusExpired(task: TaskItem, now: string): boolean` — true once
  `now > task.deadline` and `!task.done`.

## 3. Bonus task lifecycle

- **Creation**: the existing "add task" form (backing `createTaskItem` in
  `tasks.ts`) gains an optional "bonus task" toggle. Toggling it on reveals a
  difficulty picker (small/medium/large) and a deadline field, both required
  to submit. Category selection, optional for plain tasks, becomes required
  when the bonus toggle is on — if left unset, the user is prompted rather
  than the bonus points silently having nowhere to go in
  `pointsByCategory`. `bonusPoints` is computed via `computeBonusPoints` and
  stored on the created `TaskItem`.
- **While active**: the task displays a live countdown to its deadline.
  (Presentation is owned by the visual redesign track — this spec only
  requires the `deadline` field be available to compute one from.)
- **Completed before deadline**: `toggleTaskDone` (`tasks.ts`), when marking
  a non-expired bonus task done, awards `task.bonusPoints` into
  `UserProgress` — bumping `totalPoints`/`overallLevel` and
  `pointsByCategory`/`levelByCategory` for `task.categoryId`, via the same
  shape of update `applyCheckInPoints` already performs for habits.
  Un-checking a same-day completed bonus task reverses the award
  symmetrically, mirroring how `performCheckOut` reverses habit points in
  `checkInFlow.ts`.
- **Deadline passes uncompleted**: the task is **not** deleted or locked. It
  silently reverts to behaving like a plain task — `bonus`/`difficulty`/
  `deadline`/`bonusPoints` stay on the record for history, but
  `isBonusExpired` now returns true, so completing it late awards zero
  points (identical to today's plain-task behavior) and it renders with no
  special/punitive treatment. This follows the same compassionate-failure
  principle as the visual redesign's missed-day rule: a miss is quiet, never
  scolding.

## 4. Daily boosted habit

New pure-logic module `src/lib/gamification/dailyBoost.ts`:

- `BOOST_MULTIPLIER = 2` — the boosted habit's `pointValue` is doubled for
  that day's check-in only. Nothing else about the habit changes.
- `pickBoostedHabit(habits: Habit[]): string` — weighted-random selection
  over a user's active habits, weight `1 / (currentStreak + 1)` so habits
  with a lower (or broken) current streak are more likely to be picked. It's
  a weighted draw, not an always-pick-the-worst rule, so which habit gets
  boosted still feels unpredictable day to day rather than mechanically
  obvious. Uses `Habit.currentStreak`, already denormalized on the habit
  record — no extra Firestore reads needed.

New Firestore module `src/lib/firestore/dailyBoost.ts`:

- `getOrCreateDailyBoost(date: string, habits: Habit[]): Promise<DailyBoost>`
  — reads the `dailyBoosts/{date}` doc if it exists; otherwise calls
  `pickBoostedHabit`, persists the result, and returns it. Stable for the
  rest of that calendar day regardless of how many times or from how many
  places it's requested.

**Integration**: `performCheckIn` in `checkInFlow.ts` calls
`getOrCreateDailyBoost` for the check-in's date before calling
`applyCheckInPoints`. If the checked-in `habit.id` matches the boost's
`habitId`, the `pointValue` passed into `applyCheckInPoints` is multiplied by
`BOOST_MULTIPLIER` first. `performCheckOut`'s point reversal mirrors the same
multiplier lookup so undoing a boosted check-in reverses the correct amount.

## 5. Testing

Following the existing pattern (`src/lib/gamification/*.test.ts`,
`src/lib/firestore/*.test.ts`):

- `bonusTasks.test.ts` — `computeBonusPoints` across difficulty tiers and
  deadline lengths (including the cap), `isBonusExpired` boundary cases.
- `dailyBoost.test.ts` — `pickBoostedHabit`'s weighting behavior (lower
  streak → higher selection frequency over repeated trials, but not
  exclusively deterministic), `BOOST_MULTIPLIER` application.
- Extend `checkInFlow.test.ts` — boosted habit doubles points on check-in
  and reverses correctly on check-out; non-boosted habits unaffected.
- Extend `tasks.test.ts` — bonus points awarded on timely completion,
  reversed on un-toggle, zero points and no special state after a missed
  deadline.

## Out of scope

- Multiple simultaneous boosted habits, or boosting more than one habit per
  day.
- Bonus mechanics for recurring habits themselves (only one-off tasks can be
  marked bonus).
- Any change to milestone logic, badge awarding, or streak-freeze mechanics.
- Deadline reminder notifications for bonus tasks.
- All visual/pixel-art presentation (countdown styling, boosted-habit
  indicator, bonus-task badge) — owned by the separate visual redesign spec;
  this spec only guarantees the underlying data is available to render.

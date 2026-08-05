# Quest Architecture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Group habits into 7 expandable "Quest" cards with per-quest progress rings on `/dashboard`, moving today's milestones/points-chart dashboard to a new `/progress` page.

**Architecture:** Add a `Quest`/`QuestId` type and a fixed seed list (same pattern as `CategoryId`/`CATEGORY_SEED`). `Habit` gains an optional `questId` field, additive alongside its existing `categoryId`. Quest progress is derived at render time from today's `checkIns` — no new Firestore collection. `/dashboard` is rewritten to render quest cards; the current dashboard content moves verbatim to `/progress`; `/habits` is untouched.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Firebase Firestore (client SDK), Jest + ts-jest + Testing Library, Tailwind 4.

## Global Constraints

- Additive data model only: existing `Habit` docs in Firestore have no `questId` field; code must treat `undefined` the same as `null` (unassigned) — never assume the field is present.
- No changes to `CategoryId`, `Category`, `CATEGORY_SEED`, or anything in `src/lib/gamification/points.ts`, `streak.ts`, `milestones.ts`, `dailyBoost.ts`, `bonusTasks.ts` — mascot/points/streak/milestone logic is out of scope.
- No new Firestore collection for quest completion tracking; quest progress is always `checkedInCount / totalHabitsInQuest`, computed from `habits` + today's `checkIns`, same pattern `HabitList`/`/dashboard` already use.
- Follow the codebase's existing test conventions: components under `src/components` get a co-located `ComponentName.test.tsx`; Firestore-backed tests that need `resetEmulatorProject` (like `habits.test.ts`) run with `@jest-environment node` and require the Firestore emulator to be running (`npm run` scripts already assume this per `scripts/dev-emulator.sh` — do not add new emulator plumbing).
- Per the spec's explicit exclusions: no per-quest bonus XP, no "choose one of N" quest semantics, no changes to the 9 existing categories, no Sunday Reset / Meal Prep content, no full real habit-checklist content (placeholder habits only).
- This project is deployed and used live on a phone — local changes are invisible until `firebase deploy` runs. The final task in this plan pushes and deploys.

---

## File Structure

**New files:**
- `src/lib/seed/quests.ts` — `QUEST_SEED: Quest[]` constant, same pattern as `src/lib/seed/categories.ts`.
- `src/lib/seed/quests.test.ts`
- `src/lib/gamification/questProgress.ts` — `computeQuestProgress()`, pure function, no Firestore.
- `src/lib/gamification/questProgress.test.ts`
- `src/components/pixel/PixelRing.tsx` — reusable circular progress ring, styled to match `PixelCard`/`PixelButton`.
- `src/components/pixel/PixelRing.test.tsx`
- `src/components/QuestCard.tsx` — one quest's card: ring + header + expand/collapse habit list (reuses `HabitCard`).
- `src/components/QuestCard.test.tsx`
- `src/app/progress/page.tsx` — today's dashboard content (mascot strip, milestones, points chart, tasks link), moved verbatim.
- `src/app/progress/page.test.tsx` — today's `dashboard/page.test.tsx`, moved and updated to import from `./page` in the new location.

**Modified files:**
- `src/lib/types.ts` — add `QuestId`, `Quest`, `Habit.questId`.
- `src/lib/firestore/habits.ts` — `CreateHabitInput.questId` (optional), `createHabit()` persists it (defaulting to `null`).
- `src/lib/firestore/habits.test.ts` — one new test asserting the default/explicit `questId` behavior.
- `src/components/AddHabitForm.tsx` — add a Quest picker (defaults to "None" → `null`), so habits can be assigned to a quest through the existing UI (no separate seed script needed).
- `src/components/AddHabitForm.test.tsx` — update existing assertions to include `questId`, add a test for picking a quest.
- `src/components/BottomNav.tsx` — insert a `Progress` tab between `Habits` and `Dashboard`.
- `src/components/BottomNav.test.tsx` — update tab-count/href assertions, add a `Progress` assertion.
- `src/app/dashboard/page.tsx` — rewritten: renders `QUEST_SEED` as `QuestCard`s instead of milestones/chart.
- `src/app/dashboard/page.test.tsx` — rewritten: asserts quest cards render, expand/collapse behavior, ring reflects check-ins.

**Deleted:** none — `dashboard/page.tsx`'s old content is relocated to `progress/page.tsx`, not removed from the app.

---

### Task 1: Quest data model

**Files:**
- Modify: `src/lib/types.ts`

**Interfaces:**
- Produces: `QuestId` (union of 7 string literals), `Quest { id, name, glyph, order }`, `Habit.questId: QuestId | null`.

- [ ] **Step 1: Add the types**

In `src/lib/types.ts`, after the existing `CategoryId`/`Category` block (after line 15), add:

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
  glyph: string;
  order: number;
}
```

Then add `questId: QuestId | null;` to the `Habit` interface, right after the existing `categoryId: CategoryId;` line:

```ts
export interface Habit {
  id: string;
  categoryId: CategoryId;
  questId: QuestId | null;
  name: string;
  icon: string; // emoji, e.g. "💧" — MVP placeholder icon system
  kind: HabitKind;
  pointValue: number;
  reminderTime: string | null; // "HH:MM" 24hr, or null for no reminder
  currentStreak: number;
  longestStreak: number;
  createdAt: string; // ISO date
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: Errors in `src/lib/firestore/habits.ts` (object literal missing `questId`) — that's fine, Task 3 fixes it. Confirm there are no *other* unexpected errors (e.g. in `src/components/mascot` or gamification files) — if there are, stop and re-read this step's diff.

- [ ] **Step 3: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat: add Quest and QuestId types, questId on Habit"
```

---

### Task 2: Quest seed list

**Files:**
- Create: `src/lib/seed/quests.ts`
- Test: `src/lib/seed/quests.test.ts`

**Interfaces:**
- Consumes: `Quest`, `QuestId` from `@/lib/types` (Task 1).
- Produces: `QUEST_SEED: Quest[]`, ordered, consumed by `dashboard/page.tsx` (Task 9) and `AddHabitForm.tsx` (Task 4).

- [ ] **Step 1: Write the failing test**

Create `src/lib/seed/quests.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/seed/quests.test.ts`
Expected: FAIL — `Cannot find module './quests'`

- [ ] **Step 3: Write the implementation**

Create `src/lib/seed/quests.ts`:

```ts
import type { Quest } from "@/lib/types";

export const QUEST_SEED: Quest[] = [
  { id: "morning_ritual", name: "Morning Ritual", glyph: "🌅", order: 0 },
  { id: "train_body", name: "Train Body", glyph: "💪", order: 1 },
  { id: "learn", name: "Learn", glyph: "🧠", order: 2 },
  { id: "deep_work", name: "Deep Work", glyph: "⚒️", order: 3 },
  { id: "grow_brand", name: "Grow Your Brand", glyph: "📣", order: 4 },
  { id: "advance_career", name: "Advance Your Career", glyph: "🎤", order: 5 },
  { id: "reflect_reset", name: "Reflect & Reset", glyph: "🌙", order: 6 },
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/seed/quests.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/seed/quests.ts src/lib/seed/quests.test.ts
git commit -m "feat: seed the 7 fixed quests"
```

---

### Task 3: Persist `questId` on habit creation

**Files:**
- Modify: `src/lib/firestore/habits.ts:19-45`
- Modify: `src/lib/firestore/habits.test.ts`

**Interfaces:**
- Consumes: `QuestId` from `@/lib/types` (Task 1).
- Produces: `CreateHabitInput.questId?: QuestId | null` (optional — callers that omit it get `null`), consumed by `AddHabitForm.tsx` (Task 4).

- [ ] **Step 1: Write the failing test**

In `src/lib/firestore/habits.test.ts`, add after the "defaults the icon when none is given" test (after line 55):

```ts
  it("defaults questId to null when none is given", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Stretch",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    expect(habit.questId).toBeNull();
  });

  it("persists the given questId", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Drink water",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
      questId: "morning_ritual",
    });
    expect(habit.questId).toBe("morning_ritual");
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/firestore/habits.test.ts`
Expected: FAIL — first new test fails because `habit.questId` is `undefined`, not `null` (the field doesn't exist yet); TypeScript will also flag `questId` as an unknown property on the second test's input object.

- [ ] **Step 3: Implement**

In `src/lib/firestore/habits.ts`, update `CreateHabitInput` (lines 19-26):

```ts
export interface CreateHabitInput {
  categoryId: CategoryId;
  questId?: QuestId | null;
  name: string;
  icon?: string;
  kind: HabitKind;
  pointValue: number;
  reminderTime: string | null;
}
```

Update the import on line 13:

```ts
import type { Habit, HabitCheckIn, CategoryId, HabitKind, QuestId } from "@/lib/types";
```

Update the `habit` object literal inside `createHabit` (lines 31-42) to include `questId`:

```ts
  const habit: Habit = {
    id: ref.id,
    categoryId: input.categoryId,
    questId: input.questId ?? null,
    name: input.name,
    icon: input.icon ?? DEFAULT_HABIT_ICON,
    kind: input.kind,
    pointValue: input.pointValue,
    reminderTime: input.reminderTime,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: new Date().toISOString(),
  };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/firestore/habits.test.ts`
Expected: PASS (all tests, including the two new ones). Requires the Firestore emulator running — if it isn't, start it per the project's existing emulator workflow before running this.

- [ ] **Step 5: Commit**

```bash
git add src/lib/firestore/habits.ts src/lib/firestore/habits.test.ts
git commit -m "feat: persist optional questId on habit creation"
```

---

### Task 4: Quest picker in AddHabitForm

**Files:**
- Modify: `src/components/AddHabitForm.tsx`
- Modify: `src/components/AddHabitForm.test.tsx`

**Interfaces:**
- Consumes: `QUEST_SEED` from `@/lib/seed/quests` (Task 2), `CreateHabitInput` from `@/lib/firestore/habits` (Task 3).
- Produces: `onSubmit` payload now always includes `questId: QuestId | null`.

- [ ] **Step 1: Write the failing tests**

In `src/components/AddHabitForm.test.tsx`, update the two existing `toHaveBeenCalledWith` assertions (lines 12-19 and 33-40) to include `questId: null`:

```ts
    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "health",
      questId: null,
      name: "Drink water",
      icon: "💧",
      kind: "positive",
      pointValue: 10,
      reminderTime: null,
    });
```

```ts
    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "hygiene",
      questId: null,
      name: "Skip late snacks",
      icon: "🌱",
      kind: "avoidance",
      pointValue: 20,
      reminderTime: null,
    });
```

Then add a new test after the "shows an error..." test (after line 51):

```ts
  it("submits the selected quest", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Drink water" } });
    fireEvent.change(screen.getByLabelText("Quest"), { target: { value: "morning_ritual" } });
    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ questId: "morning_ritual" })
    );
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/AddHabitForm.test.tsx`
Expected: FAIL — the two updated assertions fail (`questId` missing from actual call), the new test fails (`getByLabelText("Quest")` finds nothing).

- [ ] **Step 3: Implement**

In `src/components/AddHabitForm.tsx`, update the imports (lines 4-6):

```ts
import type { CategoryId, HabitKind, QuestId } from "@/lib/types";
import type { CreateHabitInput } from "@/lib/firestore/habits";
import { CATEGORY_SEED } from "@/lib/seed/categories";
import { QUEST_SEED } from "@/lib/seed/quests";
```

Add state after the `categoryId` state (after line 17):

```ts
  const [questId, setQuestId] = useState<QuestId | null>(null);
```

Include it in the submit payload (inside `handleSubmit`, lines 30-37):

```ts
    onSubmit({
      categoryId,
      questId,
      name: name.trim(),
      icon,
      kind,
      pointValue,
      reminderTime: null,
    });
```

Add the picker UI after the Category `<select>` block (after line 91, before the "Habit kind" `role="group"` block):

```tsx
      <p className="pixel-font text-xs uppercase opacity-80">Quest</p>
      <select
        aria-label="Quest"
        value={questId ?? ""}
        onChange={(e) => setQuestId((e.target.value || null) as QuestId | null)}
        className="pixel-border-sm px-2 py-2"
        style={{ background: "var(--kovu-bone)" }}
      >
        <option value="">None</option>
        {QUEST_SEED.map((q) => (
          <option key={q.id} value={q.id}>
            {q.name}
          </option>
        ))}
      </select>
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/components/AddHabitForm.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add src/components/AddHabitForm.tsx src/components/AddHabitForm.test.tsx
git commit -m "feat: add quest picker to AddHabitForm"
```

---

### Task 5: `computeQuestProgress`

**Files:**
- Create: `src/lib/gamification/questProgress.ts`
- Test: `src/lib/gamification/questProgress.test.ts`

**Interfaces:**
- Consumes: `Habit`, `QuestId` from `@/lib/types`.
- Produces: `computeQuestProgress(questId, habits, checkedInTodayIds): QuestProgress` where `QuestProgress = { checkedInCount: number; totalHabits: number; ratio: number }`. Consumed by `dashboard/page.tsx` (Task 9).

- [ ] **Step 1: Write the failing test**

Create `src/lib/gamification/questProgress.test.ts`:

```ts
import { computeQuestProgress } from "./questProgress";
import type { Habit } from "@/lib/types";

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: "h1",
    categoryId: "health",
    questId: null,
    name: "Test habit",
    icon: "⭐",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("computeQuestProgress", () => {
  it("returns 0/0 with ratio 0 when no habits belong to the quest", () => {
    const result = computeQuestProgress("morning_ritual", [], new Set());
    expect(result).toEqual({ checkedInCount: 0, totalHabits: 0, ratio: 0 });
  });

  it("counts only habits assigned to the given quest", () => {
    const habits = [
      makeHabit({ id: "a", questId: "morning_ritual" }),
      makeHabit({ id: "b", questId: "train_body" }),
      makeHabit({ id: "c", questId: null }),
    ];
    const result = computeQuestProgress("morning_ritual", habits, new Set());
    expect(result.totalHabits).toBe(1);
  });

  it("counts checked-in habits and computes ratio", () => {
    const habits = [
      makeHabit({ id: "a", questId: "morning_ritual" }),
      makeHabit({ id: "b", questId: "morning_ritual" }),
    ];
    const result = computeQuestProgress("morning_ritual", habits, new Set(["a"]));
    expect(result).toEqual({ checkedInCount: 1, totalHabits: 2, ratio: 0.5 });
  });

  it("treats undefined questId (pre-migration habits) as unassigned", () => {
    const habits = [makeHabit({ id: "a", questId: undefined as unknown as null })];
    const result = computeQuestProgress("morning_ritual", habits, new Set(["a"]));
    expect(result.totalHabits).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/gamification/questProgress.test.ts`
Expected: FAIL — `Cannot find module './questProgress'`

- [ ] **Step 3: Implement**

Create `src/lib/gamification/questProgress.ts`:

```ts
import type { Habit, QuestId } from "@/lib/types";

export interface QuestProgress {
  checkedInCount: number;
  totalHabits: number;
  ratio: number;
}

export function computeQuestProgress(
  questId: QuestId,
  habits: Habit[],
  checkedInTodayIds: Set<string>
): QuestProgress {
  const questHabits = habits.filter((h) => h.questId === questId);
  const totalHabits = questHabits.length;
  const checkedInCount = questHabits.filter((h) => checkedInTodayIds.has(h.id)).length;
  const ratio = totalHabits === 0 ? 0 : checkedInCount / totalHabits;
  return { checkedInCount, totalHabits, ratio };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/gamification/questProgress.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/gamification/questProgress.ts src/lib/gamification/questProgress.test.ts
git commit -m "feat: add computeQuestProgress"
```

---

### Task 6: `PixelRing` component

**Files:**
- Create: `src/components/pixel/PixelRing.tsx`
- Test: `src/components/pixel/PixelRing.test.tsx`

**Interfaces:**
- Produces: `PixelRing({ ratio, size?, label? })` — renders an SVG ring; `ratio` is clamped to `[0, 1]`. Consumed by `QuestCard.tsx` (Task 7).

- [ ] **Step 1: Write the failing test**

Create `src/components/pixel/PixelRing.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { PixelRing } from "./PixelRing";

describe("PixelRing", () => {
  it("renders with a data-ratio attribute reflecting the given ratio", () => {
    render(<PixelRing ratio={0.5} />);
    expect(screen.getByTestId("pixel-ring")).toHaveAttribute("data-ratio", "0.5");
  });

  it("clamps ratios above 1 down to 1", () => {
    render(<PixelRing ratio={1.5} />);
    expect(screen.getByTestId("pixel-ring")).toHaveAttribute("data-ratio", "1");
  });

  it("clamps negative ratios up to 0", () => {
    render(<PixelRing ratio={-0.2} />);
    expect(screen.getByTestId("pixel-ring")).toHaveAttribute("data-ratio", "0");
  });

  it("renders an optional center label", () => {
    render(<PixelRing ratio={1} label="2/2" />);
    expect(screen.getByText("2/2")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/pixel/PixelRing.test.tsx`
Expected: FAIL — `Cannot find module './PixelRing'`

- [ ] **Step 3: Implement**

Create `src/components/pixel/PixelRing.tsx`:

```tsx
interface PixelRingProps {
  ratio: number; // 0..1
  size?: number;
  label?: string;
}

export function PixelRing({ ratio, size = 44, label }: PixelRingProps) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const strokeWidth = 4;
  const radius = size / 2 - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const center = size / 2;

  return (
    <svg
      data-testid="pixel-ring"
      data-ratio={clamped}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
    >
      <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--kovu-bone)" strokeWidth={strokeWidth} />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="var(--kovu-gold)"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${center} ${center})`}
      />
      {label && (
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={size * 0.26}
          fontFamily="var(--font-pixel), monospace"
          fill="#1a1224"
        >
          {label}
        </text>
      )}
    </svg>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/pixel/PixelRing.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add src/components/pixel/PixelRing.tsx src/components/pixel/PixelRing.test.tsx
git commit -m "feat: add PixelRing progress component"
```

---

### Task 7: `QuestCard` component

**Files:**
- Create: `src/components/QuestCard.tsx`
- Test: `src/components/QuestCard.test.tsx`

**Interfaces:**
- Consumes: `PixelRing` (Task 6), `PixelCard` (existing), `HabitCard` (existing, `src/components/HabitCard.tsx`), `Quest`/`Habit` types (Task 1), `QuestProgress` (Task 5).
- Produces: `QuestCard({ quest, habits, progress, expanded, onToggle, checkedInTodayIds, onCheckIn, onCheckOut })`. Consumed by `dashboard/page.tsx` (Task 9).

- [ ] **Step 1: Write the failing test**

Create `src/components/QuestCard.test.tsx`:

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { QuestCard } from "./QuestCard";
import type { Habit, Quest } from "@/lib/types";

const quest: Quest = { id: "morning_ritual", name: "Morning Ritual", glyph: "🌅", order: 0 };

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: "h1",
    categoryId: "health",
    questId: "morning_ritual",
    name: "Drink water",
    icon: "💧",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("QuestCard", () => {
  it("shows the quest name and glyph", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[]}
        progress={{ checkedInCount: 0, totalHabits: 0, ratio: 0 }}
        expanded={false}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.getByText("Morning Ritual")).toBeInTheDocument();
    expect(screen.getByText("🌅")).toBeInTheDocument();
  });

  it("does not render habits when collapsed", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[makeHabit({})]}
        progress={{ checkedInCount: 0, totalHabits: 1, ratio: 0 }}
        expanded={false}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.queryByText("Drink water")).not.toBeInTheDocument();
  });

  it("renders its habits when expanded", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[makeHabit({})]}
        progress={{ checkedInCount: 0, totalHabits: 1, ratio: 0 }}
        expanded={true}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.getByText("Drink water")).toBeInTheDocument();
  });

  it("calls onToggle when the header is clicked", () => {
    const onToggle = jest.fn();
    render(
      <QuestCard
        quest={quest}
        habits={[makeHabit({})]}
        progress={{ checkedInCount: 0, totalHabits: 1, ratio: 0 }}
        expanded={false}
        onToggle={onToggle}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    fireEvent.click(screen.getByTestId("quest-card-header"));
    expect(onToggle).toHaveBeenCalled();
  });

  it("is not clickable when the quest has zero habits", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[]}
        progress={{ checkedInCount: 0, totalHabits: 0, ratio: 0 }}
        expanded={false}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.getByTestId("quest-card-header")).toBeDisabled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/QuestCard.test.tsx`
Expected: FAIL — `Cannot find module './QuestCard'`

- [ ] **Step 3: Implement**

Create `src/components/QuestCard.tsx`:

```tsx
import type { Habit, Quest } from "@/lib/types";
import type { QuestProgress } from "@/lib/gamification/questProgress";
import { PixelCard } from "./pixel/PixelCard";
import { PixelRing } from "./pixel/PixelRing";
import { HabitCard } from "./HabitCard";

interface QuestCardProps {
  quest: Quest;
  habits: Habit[];
  progress: QuestProgress;
  expanded: boolean;
  onToggle: () => void;
  checkedInTodayIds: Set<string>;
  onCheckIn: (habitId: string) => void;
  onCheckOut: (habitId: string) => void;
}

export function QuestCard({
  quest,
  habits,
  progress,
  expanded,
  onToggle,
  checkedInTodayIds,
  onCheckIn,
  onCheckOut,
}: QuestCardProps) {
  const hasHabits = progress.totalHabits > 0;

  return (
    <PixelCard className="flex flex-col gap-3">
      <button
        type="button"
        data-testid="quest-card-header"
        onClick={onToggle}
        disabled={!hasHabits}
        aria-expanded={expanded}
        className="flex items-center gap-3 w-full text-left disabled:opacity-60"
      >
        <PixelRing ratio={progress.ratio} label={`${progress.checkedInCount}/${progress.totalHabits}`} />
        <span aria-hidden="true" className="text-xl">
          {quest.glyph}
        </span>
        <span className="pixel-font text-sm uppercase">{quest.name}</span>
      </button>
      {expanded && hasHabits && (
        <div data-testid="quest-card-habits" className="flex flex-col gap-3">
          {habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onCheckIn={onCheckIn}
              onCheckOut={onCheckOut}
              checkedInToday={checkedInTodayIds.has(habit.id)}
            />
          ))}
        </div>
      )}
    </PixelCard>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/QuestCard.test.tsx`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/components/QuestCard.tsx src/components/QuestCard.test.tsx
git commit -m "feat: add QuestCard component"
```

---

### Task 8: Move existing dashboard content to `/progress`, add nav tab

**Files:**
- Create: `src/app/progress/page.tsx` (copy of current `src/app/dashboard/page.tsx`, unchanged)
- Create: `src/app/progress/page.test.tsx` (copy of current `src/app/dashboard/page.test.tsx`, import path updated)
- Modify: `src/components/BottomNav.tsx`
- Modify: `src/components/BottomNav.test.tsx`

**Interfaces:**
- No new interfaces — this task relocates existing, working code and its test verbatim.

- [ ] **Step 1: Copy the dashboard page and test to `/progress`**

```bash
mkdir -p src/app/progress
git mv src/app/dashboard/page.tsx src/app/progress/page.tsx
git mv src/app/dashboard/page.test.tsx src/app/progress/page.test.tsx
```

In `src/app/progress/page.test.tsx`, change line 2 from:

```ts
import DashboardPage from "./page";
```

to:

```ts
import ProgressPage from "./page";
```

And update every `<DashboardPage />` usage in the file to `<ProgressPage />` (4 occurrences, one per `it` block).

In `src/app/progress/page.tsx`, rename the component (line 16) from:

```ts
export default function DashboardPage() {
```

to:

```ts
export default function ProgressPage() {
```

- [ ] **Step 2: Run the moved test to verify it still passes**

Run: `npm test -- src/app/progress/page.test.tsx`
Expected: PASS (4 tests, same as before the move)

- [ ] **Step 3: Write the failing BottomNav test**

In `src/components/BottomNav.test.tsx`, update the first test (lines 22-29) — rename it and add a Progress assertion:

```ts
  it("renders all seven tabs with correct hrefs", () => {
    mockUsePathname.mockReturnValue("/");
    render(<BottomNav />);
    expect(screen.getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /habits/i })).toHaveAttribute("href", "/habits");
    expect(screen.getByRole("link", { name: /progress/i })).toHaveAttribute("href", "/progress");
    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: /profile/i })).toHaveAttribute("href", "/profile");
    expect(screen.getByRole("link", { name: /settings/i })).toHaveAttribute("href", "/settings");
  });
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- src/components/BottomNav.test.tsx`
Expected: FAIL — no link named "progress" exists yet.

- [ ] **Step 5: Implement**

In `src/components/BottomNav.tsx`, update `TABS` (lines 12-19) to insert Progress after Habits:

```ts
const TABS: Tab[] = [
  { href: "/", label: "Home", glyph: "🏠" },
  { href: "/habits", label: "Habits", glyph: "🐾" },
  { href: "/progress", label: "Progress", glyph: "📈" },
  { href: "/dashboard", label: "Dashboard", glyph: "📅" },
  { href: "/kovu", label: "Kovu", glyph: "🦁" },
  { href: "/profile", label: "Profile", glyph: "👤" },
  { href: "/settings", label: "Settings", glyph: "⚙" },
];
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- src/components/BottomNav.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 7: Commit**

```bash
git add src/app/progress src/components/BottomNav.tsx src/components/BottomNav.test.tsx
git status
```

Confirm the status shows `src/app/dashboard/page.tsx` and `src/app/dashboard/page.test.tsx` as renamed (`R`) into `src/app/progress/`, not deleted-and-added — if git shows them as a plain delete + untracked add, that's still fine functionally (the `git mv` already staged it), just note it's a rename for the commit message.

```bash
git commit -m "refactor: move dashboard content to /progress, add Progress nav tab"
```

---

### Task 9: Quest-based `/dashboard`

**Files:**
- Create: `src/app/dashboard/page.tsx`
- Create: `src/app/dashboard/page.test.tsx`

**Interfaces:**
- Consumes: `QUEST_SEED` (Task 2), `computeQuestProgress` (Task 5), `QuestCard` (Task 7), `performCheckIn`/`performCheckOut` from `@/lib/firestore/checkInFlow` (existing), `getCurrentAppDate` from `@/lib/appDate` (existing).

- [ ] **Step 1: Write the failing test**

Create `src/app/dashboard/page.test.tsx`:

```tsx
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DashboardPage from "./page";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@/lib/firestore/checkInFlow", () => ({
  performCheckIn: jest.fn().mockResolvedValue(undefined),
  performCheckOut: jest.fn().mockResolvedValue(undefined),
}));

const HABITS = [
  {
    id: "a",
    categoryId: "health",
    questId: "morning_ritual",
    name: "Drink water",
    icon: "💧",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "b",
    categoryId: "health",
    questId: "morning_ritual",
    name: "Make bed",
    icon: "🛏️",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

jest.mock("firebase/firestore", () => ({
  collection: jest.fn((_db: unknown, name: string) => name),
  query: jest.fn((name: string) => name),
  where: jest.fn(),
  getDocs: jest.fn((name: string) => {
    if (name === "habits") {
      return Promise.resolve({ docs: HABITS.map((h) => ({ data: () => h })) });
    }
    if (name === "checkIns") {
      return Promise.resolve({
        docs: [{ data: () => ({ id: "c1", habitId: "a", date: "2026-01-01", completed: true }) }],
      });
    }
    return Promise.resolve({ docs: [] });
  }),
}));

describe("DashboardPage (Quests)", () => {
  it("renders all 7 quests", async () => {
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("Morning Ritual")).toBeInTheDocument());
    expect(screen.getByText("Train Body")).toBeInTheDocument();
    expect(screen.getByText("Reflect & Reset")).toBeInTheDocument();
  });

  it("shows the checked-in/total ratio for a quest with habits", async () => {
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("1/2")).toBeInTheDocument());
  });

  it("expands a quest's habits on click, and collapses when another is opened", async () => {
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("Morning Ritual")).toBeInTheDocument());

    const headers = screen.getAllByTestId("quest-card-header");
    fireEvent.click(headers[0]); // Morning Ritual
    expect(await screen.findByText("Drink water")).toBeInTheDocument();

    // Train Body has zero habits, so its header is a disabled button — clicking
    // it is a true no-op: it must not fire onToggle, so Morning Ritual (already
    // expanded) stays expanded and "Drink water" stays visible.
    fireEvent.click(headers[1]);
    expect(screen.getByText("Drink water")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/app/dashboard/page.test.tsx`
Expected: FAIL — the existing `dashboard/page.tsx` (moved to `/progress` in Task 8) no longer exists at this path, so this is a fresh failure (`Cannot find module './page'`) until Step 3.

- [ ] **Step 3: Implement**

Create `src/app/dashboard/page.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { performCheckIn, performCheckOut } from "@/lib/firestore/checkInFlow";
import { getCurrentAppDate } from "@/lib/appDate";
import { QuestCard } from "@/components/QuestCard";
import { QUEST_SEED } from "@/lib/seed/quests";
import { computeQuestProgress } from "@/lib/gamification/questProgress";
import type { Habit, HabitCheckIn } from "@/lib/types";

export default function DashboardPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkedInTodayIds, setCheckedInTodayIds] = useState<Set<string>>(new Set());
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null);

  async function reload() {
    const db = getFirestoreClient();
    const today = getCurrentAppDate();
    const [habitsSnap, checkInsSnap] = await Promise.all([
      getDocs(collection(db, "habits")),
      getDocs(query(collection(db, "checkIns"), where("date", "==", today))),
    ]);
    setHabits(habitsSnap.docs.map((d) => d.data() as Habit));
    setCheckedInTodayIds(
      new Set(checkInsSnap.docs.map((d) => (d.data() as HabitCheckIn).habitId))
    );
  }

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      await reload();
    })();
  }, []);

  async function handleCheckIn(habitId: string) {
    if (checkedInTodayIds.has(habitId)) return;
    setCheckedInTodayIds((prev) => new Set(prev).add(habitId));
    try {
      await performCheckIn(habitId, getCurrentAppDate());
    } finally {
      await reload();
    }
  }

  async function handleCheckOut(habitId: string) {
    if (!checkedInTodayIds.has(habitId)) return;
    setCheckedInTodayIds((prev) => {
      const next = new Set(prev);
      next.delete(habitId);
      return next;
    });
    try {
      await performCheckOut(habitId, getCurrentAppDate());
    } finally {
      await reload();
    }
  }

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-4 pb-24">
      <div className="pixel-font">
        <p className="text-xs opacity-70">TODAY</p>
        <h1 className="text-2xl uppercase">Quests</h1>
      </div>
      {QUEST_SEED.map((quest) => {
        const questHabits = habits.filter((h) => h.questId === quest.id);
        const progress = computeQuestProgress(quest.id, habits, checkedInTodayIds);
        return (
          <QuestCard
            key={quest.id}
            quest={quest}
            habits={questHabits}
            progress={progress}
            expanded={expandedQuestId === quest.id}
            onToggle={() => setExpandedQuestId((prev) => (prev === quest.id ? null : quest.id))}
            checkedInTodayIds={checkedInTodayIds}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
          />
        );
      })}
    </main>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/app/dashboard/page.test.tsx`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/page.tsx src/app/dashboard/page.test.tsx
git commit -m "feat: rebuild /dashboard as the quest view"
```

---

### Task 10: Full verification, manual seeding, deploy

**Files:** none (verification + deployment only)

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: All suites pass, including the Firestore-emulator-backed suites (`src/lib/firestore/*.test.ts`) — start the emulator first if it isn't already running, per the project's existing `scripts/dev-emulator.sh` workflow.

- [ ] **Step 2: Type-check and lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: No errors.

- [ ] **Step 3: Manually seed placeholder habits per quest**

Run the dev server (`npm run dev`, or the project's existing emulator dev script) and, through the `/habits` page's "New Habit" form (now with the Quest picker from Task 4), add one placeholder habit per quest:

| Quest | Habit name |
|---|---|
| Morning Ritual | Drink water |
| Train Body | Workout |
| Learn | Read/listen 20 min |
| Deep Work | Focus block |
| Grow Your Brand | Post or outreach |
| Advance Your Career | Audition/rehearse/job search |
| Reflect & Reset | Journal |

Then open `/dashboard` and confirm: all 7 quest cards render, each shows an empty ring until you check in its habit, checking in fills the ring and flips it to 1/1, and tapping a card's header expands/collapses it without affecting other cards.

- [ ] **Step 4: Push and deploy**

Per this project's standing workflow (it's used live on a phone — local changes are invisible until deployed):

```bash
git push
firebase deploy
```

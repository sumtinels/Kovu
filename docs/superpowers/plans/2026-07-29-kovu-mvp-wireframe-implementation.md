# Kovu MVP Wireframe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reconcile the standalone HTML wireframe prototype against the existing Kovu Next.js app — add per-habit emoji icons, a working Add Habit flow, a mascot that reflects real progress instead of a hardcoded placeholder, and a dedicated mascot/level-up screen — so the app is usable end to end for daily habit tracking.

**Architecture:** No new architectural layer. This wires already-built, already-tested business logic (`createHabit`, `getUserProgress`, `stageForLevel`, `moodForHabits`) into UI that currently either doesn't exist (Add Habit) or ignores it (hardcoded mascot state). One new data field (`Habit.icon`), one new form component, one new route.

**Tech Stack:** Next.js (App Router), React, TypeScript, Firebase/Firestore, Jest + React Testing Library, Tailwind (utility classes) + hand-rolled pixel CSS (`globals.css`).

## Global Constraints

- Emoji are the intentional MVP icon system (per explicit user instruction: "treat this as a wireframe... use emoji's as placeholders") — not a regression to fix later in this plan.
- Category options everywhere in new UI use the real 9 categories from `src/lib/seed/categories.ts` (`CATEGORY_SEED`), never the wireframe's placeholder 6 (teal/blue/purple/rose/mustard/slate).
- No shared habit/user-progress fetching hook — each page/component keeps its own independent Firestore fetch, per existing codebase convention.
- Out of scope: `BottomNav` emoji glyphs, `/settings`, `/profile` heatmap styling, `Habit.reminderTime` UI, `AddTaskForm`, `checkInHabit`/`checkOutHabit`, gamification calculation modules.
- Every task ends with the full test suite passing (`npm test`), not just its own new tests — several tasks touch shared types that ripple into unrelated test fixtures.
- Follow existing code conventions exactly: `aria-label` on every form input, `role="alert"` for inline errors, `data-testid` for new test hooks, Firestore fetch pattern (`ensureAnonymousAuth()` then `getFirestoreClient()`), one `.test.tsx`/`.test.ts` colocated per file.

---

### Task 1: Add `icon` field to the `Habit` data model

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/firestore/habits.ts`
- Modify: `src/lib/mascot/mascotState.test.ts`
- Modify: `src/lib/gamification/milestones.test.ts`
- Modify: `src/lib/gamification/dailyBoost.test.ts`
- Modify: `src/components/HabitCard.test.tsx`
- Test: `src/lib/firestore/habits.test.ts`

**Interfaces:**
- Produces: `Habit.icon: string` (always populated, never undefined) — every later task that renders or constructs a `Habit` uses this field.
- Produces: `CreateHabitInput.icon?: string` (optional; `createHabit()` defaults to `"⭐"` when omitted) — Task 3's `AddHabitForm` always supplies an explicit icon; this optionality exists purely so the 3 unrelated Firestore integration test files (`dailyBoost.test.ts`, `checkInFlow.test.ts`, `habits.test.ts` itself) that already call `createHabit({...})` without an icon keep compiling and passing unchanged.

- [ ] **Step 1: Write the failing tests in `habits.test.ts`**

Add these two `it` blocks inside the existing `describe("habits Firestore module", ...)` block in `src/lib/firestore/habits.test.ts`, after the existing `"creates a habit with zeroed streaks"` test:

```ts
  it("creates a habit with the given icon", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Drink water",
      icon: "💧",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    expect(habit.icon).toBe("💧");
  });

  it("defaults the icon when none is given", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Stretch",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    expect(habit.icon).toBe("⭐");
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/lib/firestore/habits.test.ts`
Expected: FAIL — TypeScript compile error (`icon` does not exist on type `CreateHabitInput`) or `habit.icon` is `undefined`.

- [ ] **Step 3: Add `icon` to the `Habit` type**

In `src/lib/types.ts`, modify the `Habit` interface:

```ts
export interface Habit {
  id: string;
  categoryId: CategoryId;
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

- [ ] **Step 4: Add `icon` to `CreateHabitInput` and default it in `createHabit()`**

In `src/lib/firestore/habits.ts`, add a constant near the top (after the existing collection-name constants) and update `CreateHabitInput` and `createHabit`:

```ts
const DEFAULT_HABIT_ICON = "⭐";

export interface CreateHabitInput {
  categoryId: CategoryId;
  name: string;
  icon?: string;
  kind: HabitKind;
  pointValue: number;
  reminderTime: string | null;
}

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
  const db = getFirestoreClient();
  const ref = doc(collection(db, HABITS_COLLECTION));
  const habit: Habit = {
    id: ref.id,
    categoryId: input.categoryId,
    name: input.name,
    icon: input.icon ?? DEFAULT_HABIT_ICON,
    kind: input.kind,
    pointValue: input.pointValue,
    reminderTime: input.reminderTime,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: new Date().toISOString(),
  };
  await setDoc(ref, habit);
  return habit;
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test -- src/lib/firestore/habits.test.ts`
Expected: PASS (needs the Firestore emulator running — see the existing `resetEmulatorProject` setup in the file; if the emulator isn't running, start it per the project's existing test docs before running this command).

- [ ] **Step 6: Fix the three unrelated test fixtures that now fail to compile**

Adding a required `icon` field to `Habit` breaks any file that builds a full `Habit` object literal without it. Three test files do this (verified via `grep -rl "longestStreak:" src`); each needs exactly one line added to its fixture factory.

In `src/lib/mascot/mascotState.test.ts`, modify the `makeHabit` factory:

```ts
function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: "h1",
    categoryId: "health",
    name: "Test habit",
    icon: "🐾",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}
```

In `src/lib/gamification/milestones.test.ts`, modify the `habit` factory:

```ts
function habit(id: string, currentStreak: number): Habit {
  return {
    id,
    categoryId: "health",
    name: id,
    icon: "🐾",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak,
    longestStreak: currentStreak,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}
```

In `src/lib/gamification/dailyBoost.test.ts`, modify the `habit` factory:

```ts
function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "h1",
    categoryId: "health",
    name: "Walk",
    icon: "🐾",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}
```

In `src/components/HabitCard.test.tsx`, modify the `habit` fixture (this file is edited further in Task 2, but must compile now):

```ts
const habit: Habit = {
  id: "h1", categoryId: "health", name: "Drink water", icon: "💧", kind: "positive",
  pointValue: 5, reminderTime: null, currentStreak: 3, longestStreak: 5,
  createdAt: "2026-01-01T00:00:00.000Z",
};
```

- [ ] **Step 7: Run the full test suite**

Run: `npm test`
Expected: PASS — no TypeScript compile errors, all existing suites green (Firestore emulator must be running for the `firestore/*.test.ts` suites; if you can't run the emulator in this environment, run `npx tsc --noEmit` at minimum to confirm no type errors, and run the non-emulator suites: `npm test -- --testPathIgnorePatterns=firestore`).

- [ ] **Step 8: Commit**

```bash
git add src/lib/types.ts src/lib/firestore/habits.ts src/lib/firestore/habits.test.ts src/lib/mascot/mascotState.test.ts src/lib/gamification/milestones.test.ts src/lib/gamification/dailyBoost.test.ts src/components/HabitCard.test.tsx
git commit -m "feat: add icon field to Habit model"
```

---

### Task 2: `HabitCard` shows the habit's icon and category

**Files:**
- Modify: `src/components/HabitCard.tsx`
- Test: `src/components/HabitCard.test.tsx`

**Interfaces:**
- Consumes: `Habit.icon: string`, `Habit.categoryId: CategoryId` (Task 1). `CATEGORY_COLORS: Record<CategoryId, string>` from `src/lib/design/categoryColors.ts` (existing). `CATEGORY_SEED: Category[]` from `src/lib/seed/categories.ts` (existing).
- Produces: no new exports — `HabitCard`'s prop signature is unchanged.

- [ ] **Step 1: Write the failing tests**

Add these two `it` blocks to `src/components/HabitCard.test.tsx`, inside the existing `describe("HabitCard", ...)` block:

```ts
  it("shows the habit's icon on its category color", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    const icon = screen.getByTestId("habit-icon");
    expect(icon).toHaveTextContent("💧");
    expect(icon).toHaveStyle({ background: "#5b7b3c" });
  });

  it("shows the habit's category name in a chip", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    expect(screen.getByTestId("habit-category-chip")).toHaveTextContent("Health");
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/components/HabitCard.test.tsx`
Expected: FAIL — `Unable to find an element by: [data-testid="habit-icon"]`.

- [ ] **Step 3: Update `HabitCard.tsx`**

Replace the full contents of `src/components/HabitCard.tsx`:

```tsx
import type { Habit } from "@/lib/types";
import { PawCheckButton } from "./PawCheckButton";
import { PixelCard } from "./pixel/PixelCard";
import { StreakFlameIcon } from "./StreakFlameIcon";
import { CATEGORY_COLORS } from "@/lib/design/categoryColors";
import { CATEGORY_SEED } from "@/lib/seed/categories";

interface HabitCardProps {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
  onCheckOut: (habitId: string) => void;
  checkedInToday?: boolean;
}

export function HabitCard({ habit, onCheckIn, onCheckOut, checkedInToday = false }: HabitCardProps) {
  const categoryColor = CATEGORY_COLORS[habit.categoryId];
  const categoryName = CATEGORY_SEED.find((c) => c.id === habit.categoryId)?.name ?? habit.categoryId;

  return (
    <PixelCard className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span
          data-testid="habit-icon"
          className="pixel-border-sm flex items-center justify-center shrink-0"
          style={{ width: 38, height: 38, background: categoryColor, fontSize: 18 }}
        >
          {habit.icon}
        </span>
        <div>
          <p className="font-medium">{habit.name}</p>
          <p className="text-sm flex items-center gap-1.5">
            <StreakFlameIcon streak={habit.currentStreak} />
            {habit.currentStreak} day streak (best: {habit.longestStreak})
          </p>
          <span
            data-testid="habit-category-chip"
            className="pixel-font inline-block mt-1"
            style={{ background: categoryColor, color: "#fff", fontSize: 8, padding: "2px 6px" }}
          >
            {categoryName}
          </span>
        </div>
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

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- src/components/HabitCard.test.tsx`
Expected: PASS (all tests in the file, including the pre-existing ones).

- [ ] **Step 5: Commit**

```bash
git add src/components/HabitCard.tsx src/components/HabitCard.test.tsx
git commit -m "feat: show habit icon and category chip on HabitCard"
```

---

### Task 3: `AddHabitForm` component

**Files:**
- Create: `src/components/AddHabitForm.tsx`
- Test: `src/components/AddHabitForm.test.tsx`

**Interfaces:**
- Consumes: `CreateHabitInput` from `src/lib/firestore/habits.ts` (Task 1), `CategoryId`/`HabitKind` from `src/lib/types.ts`, `CATEGORY_SEED` from `src/lib/seed/categories.ts`.
- Produces: `AddHabitForm({ onSubmit: (input: CreateHabitInput) => void })` — a controlled form component, following the exact same prop-and-validation pattern as the existing `AddTaskForm`. Task 4 imports this.

- [ ] **Step 1: Write the failing tests**

Create `src/components/AddHabitForm.test.tsx`:

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { AddHabitForm } from "./AddHabitForm";

describe("AddHabitForm", () => {
  it("submits a habit with the entered name, default icon, category, kind, and point value", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Drink water" } });
    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "health",
      name: "Drink water",
      icon: "💧",
      kind: "positive",
      pointValue: 10,
      reminderTime: null,
    });
  });

  it("submits the selected icon, category, and avoidance kind", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Skip late snacks" } });
    fireEvent.click(screen.getByLabelText("Icon 🌱"));
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "hygiene" } });
    fireEvent.click(screen.getByLabelText("Avoidance"));
    fireEvent.change(screen.getByLabelText("Point value"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "hygiene",
      name: "Skip late snacks",
      icon: "🌱",
      kind: "avoidance",
      pointValue: 20,
      reminderTime: null,
    });
  });

  it("shows an error and does not submit when the name is empty", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/name/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/components/AddHabitForm.test.tsx`
Expected: FAIL — `Cannot find module './AddHabitForm'`.

- [ ] **Step 3: Create `AddHabitForm.tsx`**

```tsx
"use client";

import { useState, type FormEvent } from "react";
import type { CategoryId, HabitKind } from "@/lib/types";
import type { CreateHabitInput } from "@/lib/firestore/habits";
import { CATEGORY_SEED } from "@/lib/seed/categories";

const ICONS = ["💧", "📖", "🧘", "🌱", "🚶", "😴", "🍎", "✍️", "🏋️", "🎨"];

interface AddHabitFormProps {
  onSubmit: (input: CreateHabitInput) => void;
}

export function AddHabitForm({ onSubmit }: AddHabitFormProps) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICONS[0]);
  const [categoryId, setCategoryId] = useState<CategoryId>(CATEGORY_SEED[0].id);
  const [kind, setKind] = useState<HabitKind>("positive");
  const [pointValue, setPointValue] = useState(10);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Give the habit a name.");
      return;
    }
    setError(null);

    onSubmit({
      categoryId,
      name: name.trim(),
      icon,
      kind,
      pointValue,
      reminderTime: null,
    });

    setName("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        aria-label="Habit name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New habit"
      />
      <div role="group" aria-label="Icon" className="flex flex-wrap gap-1">
        {ICONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`Icon ${emoji}`}
            aria-pressed={icon === emoji}
            onClick={() => setIcon(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
      <select
        aria-label="Category"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value as CategoryId)}
      >
        {CATEGORY_SEED.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <div role="group" aria-label="Habit kind">
        <label>
          <input
            type="radio"
            name="kind"
            checked={kind === "positive"}
            onChange={() => setKind("positive")}
          />
          Positive
        </label>
        <label>
          <input
            type="radio"
            name="kind"
            checked={kind === "avoidance"}
            onChange={() => setKind("avoidance")}
          />
          Avoidance
        </label>
      </div>
      <input
        aria-label="Point value"
        type="number"
        min={1}
        value={pointValue}
        onChange={(e) => setPointValue(Number(e.target.value))}
      />
      {error && <p role="alert">{error}</p>}
      <button type="submit">Add habit</button>
    </form>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- src/components/AddHabitForm.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/AddHabitForm.tsx src/components/AddHabitForm.test.tsx
git commit -m "feat: add AddHabitForm component"
```

---

### Task 4: Add-Habit toggle on the Tasks screen

**Files:**
- Modify: `src/components/TaskList.tsx`
- Test: `src/components/TaskList.test.tsx` (new — `TaskList` currently has zero direct test coverage; `tasks/page.test.tsx` mocks it out entirely)

**Interfaces:**
- Consumes: `AddHabitForm` (Task 3), `createHabit` + `CreateHabitInput` from `src/lib/firestore/habits.ts` (Task 1), `PixelButton` from `src/components/pixel/PixelButton.tsx` (existing).
- Produces: no new exports — `TaskList`'s prop signature (none — it takes no props) is unchanged.

This is the Tasks screen's actual "Add Habit" entry point: a segmented toggle above the existing add-form, switching between the existing `AddTaskForm` and the new `AddHabitForm`. (It lives in `TaskList.tsx` rather than `tasks/page.tsx` because `AddTaskForm` is already rendered inside `TaskList`, not directly in the page — `tasks/page.tsx` just renders `<TaskList />`. Functionally this is still "the Tasks screen gets a toggle above the form," per the approved design.)

- [ ] **Step 1: Write the failing tests**

Create `src/components/TaskList.test.tsx`:

```tsx
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TaskList } from "./TaskList";
import { createHabit } from "@/lib/firestore/habits";
import { createTaskItem } from "@/lib/firestore/tasks";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [] }),
}));
jest.mock("@/lib/firestore/tasks", () => ({
  createTaskItem: jest.fn().mockResolvedValue(undefined),
  toggleTaskDone: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@/lib/firestore/habits", () => ({
  createHabit: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("./AddTaskForm", () => ({
  AddTaskForm: ({ onSubmit }: { onSubmit: (input: unknown) => void }) => (
    <button onClick={() => onSubmit({ categoryId: "projects", name: "New task" })}>
      submit-task-form
    </button>
  ),
}));
jest.mock("./AddHabitForm", () => ({
  AddHabitForm: ({ onSubmit }: { onSubmit: (input: unknown) => void }) => (
    <button
      onClick={() =>
        onSubmit({
          categoryId: "health",
          name: "New habit",
          icon: "💧",
          kind: "positive",
          pointValue: 10,
          reminderTime: null,
        })
      }
    >
      submit-habit-form
    </button>
  ),
}));

describe("TaskList", () => {
  it("shows the task form by default", () => {
    render(<TaskList />);
    expect(screen.getByText("submit-task-form")).toBeInTheDocument();
    expect(screen.queryByText("submit-habit-form")).not.toBeInTheDocument();
  });

  it("switches to the habit form when the Habit toggle is clicked", () => {
    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Habit" }));
    expect(screen.getByText("submit-habit-form")).toBeInTheDocument();
    expect(screen.queryByText("submit-task-form")).not.toBeInTheDocument();
  });

  it("switches back to the task form when the Task toggle is clicked", () => {
    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Habit" }));
    fireEvent.click(screen.getByRole("button", { name: "Task" }));
    expect(screen.getByText("submit-task-form")).toBeInTheDocument();
  });

  it("calls createTaskItem when a task is submitted from the task form", async () => {
    render(<TaskList />);
    fireEvent.click(screen.getByText("submit-task-form"));
    await waitFor(() =>
      expect(createTaskItem).toHaveBeenCalledWith({ categoryId: "projects", name: "New task" })
    );
  });

  it("calls createHabit when a habit is submitted from the habit form", async () => {
    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Habit" }));
    fireEvent.click(screen.getByText("submit-habit-form"));
    await waitFor(() =>
      expect(createHabit).toHaveBeenCalledWith({
        categoryId: "health",
        name: "New habit",
        icon: "💧",
        kind: "positive",
        pointValue: 10,
        reminderTime: null,
      })
    );
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/components/TaskList.test.tsx`
Expected: FAIL — `Unable to find role="button" and name "Habit"` (toggle doesn't exist yet).

- [ ] **Step 3: Update `TaskList.tsx`**

Replace the full contents of `src/components/TaskList.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { createTaskItem, toggleTaskDone, type CreateTaskItemInput } from "@/lib/firestore/tasks";
import { createHabit, type CreateHabitInput } from "@/lib/firestore/habits";
import { isBonusExpired } from "@/lib/gamification/bonusTasks";
import { AddTaskForm } from "./AddTaskForm";
import { AddHabitForm } from "./AddHabitForm";
import { BonusCountdown } from "./BonusCountdown";
import { PixelButton } from "./pixel/PixelButton";
import { PixelCard } from "./pixel/PixelCard";
import { PixelCheckbox } from "./pixel/PixelCheckbox";
import type { TaskItem } from "@/lib/types";

type AddMode = "task" | "habit";

export function TaskList() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [mode, setMode] = useState<AddMode>("task");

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

  async function handleCreateTask(input: CreateTaskItemInput) {
    await createTaskItem(input);
    await reload();
  }

  async function handleCreateHabit(input: CreateHabitInput) {
    await createHabit(input);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2" role="group" aria-label="What to add">
        <PixelButton type="button" aria-pressed={mode === "task"} onClick={() => setMode("task")}>
          Task
        </PixelButton>
        <PixelButton type="button" aria-pressed={mode === "habit"} onClick={() => setMode("habit")}>
          Habit
        </PixelButton>
      </div>
      {mode === "task" ? (
        <AddTaskForm onSubmit={handleCreateTask} />
      ) : (
        <AddHabitForm onSubmit={handleCreateHabit} />
      )}
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => {
          const active =
            Boolean(task.bonus) && !isBonusExpired(task, new Date().toISOString()) && !task.done;
          return (
            <li key={task.id}>
              <PixelCard>
                <PixelCheckbox checked={task.done} onChange={() => handleToggle(task)} label={task.name} />
                {active && task.deadline && (
                  <p className="text-xs text-amber-600">
                    ⭐ {task.bonusPoints} pts · <BonusCountdown deadline={task.deadline} />
                  </p>
                )}
              </PixelCard>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- src/components/TaskList.test.tsx src/app/tasks/page.test.tsx`
Expected: PASS (the existing `tasks/page.test.tsx` mocks `TaskList` entirely, so it's unaffected by this change, but re-run it to confirm).

- [ ] **Step 5: Commit**

```bash
git add src/components/TaskList.tsx src/components/TaskList.test.tsx
git commit -m "feat: add Task/Habit toggle to the Tasks screen"
```

---

### Task 5: Wire the mascot's stage and mood to real progress data

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/page.test.tsx`
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/dashboard/page.test.tsx`

**Interfaces:**
- Consumes: `getUserProgress(): Promise<UserProgress>` from `src/lib/firestore/userProgress.ts` (existing, untouched). `stageForLevel(overallLevel: number): MascotStage` and `moodForHabits(habits: Habit[]): MascotMood` from `src/lib/mascot/mascotState.ts` (existing, untouched — already tested, just never called from a page until now).
- Produces: no new exports.

Both `Home` and `DashboardPage` currently pass the literal `stage="cub" mood="content"` to `MascotCompanion` — this task replaces those literals with real computed values.

- [ ] **Step 1: Write the failing tests for Home**

In `src/app/page.test.tsx`, replace the whole file:

```tsx
import { render, screen } from "@testing-library/react";
import Home from "./page";

jest.mock("@/components/HabitList", () => ({
  HabitList: () => <div data-testid="habit-list" />,
}));
jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({
    docs: [
      { data: () => ({ id: "a", categoryId: "health", currentStreak: 10 }) },
      { data: () => ({ id: "b", categoryId: "learning", currentStreak: 8 }) },
    ],
  }),
}));
jest.mock("@/lib/firestore/userProgress", () => ({
  getUserProgress: jest.fn().mockResolvedValue({
    totalPoints: 450,
    overallLevel: 5,
    pointsByCategory: {},
    levelByCategory: {},
    streakFreezes: 0,
  }),
}));

describe("Home", () => {
  it("renders the mascot hero above the habits section", () => {
    render(<Home />);
    const sprite = screen.getByTestId("mascot-sprite");
    const habits = screen.getByTestId("habit-list");

    expect(sprite.compareDocumentPosition(habits) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the neglected-category badge on the hero mascot once habits load", async () => {
    render(<Home />);
    const badge = await screen.findByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("data-category", "learning");
  });

  it("derives the mascot's stage and mood from real progress and habit data, not hardcoded values", async () => {
    render(<Home />);
    const sprite = await screen.findByTestId("mascot-sprite");
    expect(sprite).toHaveAttribute("data-stage", "young_lion");
    expect(sprite).toHaveAttribute("data-mood", "energetic");
  });

  it("links to the dedicated Kovu screen", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: /view kovu/i })).toHaveAttribute("href", "/kovu");
  });
});
```

(Note: the shared habits fixture's second habit `currentStreak` changed from `0` to `8` — both habits now have `currentStreak > 0`, so `moodForHabits` computes `energetic` (activeFraction 1.0) instead of what would otherwise coincidentally match the old hardcoded `content`. The neglected-category assertion still holds: `learning` (8) is still lower than `health` (10).)

- [ ] **Step 2: Run the tests to verify the new ones fail**

Run: `npm test -- src/app/page.test.tsx`
Expected: FAIL — `data-stage` is `"cub"` not `"young_lion"` (hardcoded), and the "View Kovu" link doesn't exist yet.

- [ ] **Step 3: Update `page.tsx`**

Replace the full contents of `src/app/page.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { HabitList } from "@/components/HabitList";
import { neglectedCategory, stageForLevel, moodForHabits } from "@/lib/mascot/mascotState";
import type { Habit, UserProgress } from "@/lib/types";

export default function Home() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [progress, setProgress] = useState<UserProgress | null>(null);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const habitsSnap = await getDocs(collection(db, "habits"));
      setHabits(habitsSnap.docs.map((d) => d.data() as Habit));
      setProgress(await getUserProgress());
    })();
  }, []);

  const stage = progress ? stageForLevel(progress.overallLevel) : "cub";
  const mood = moodForHabits(habits);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8 pb-24">
      <section className="flex flex-col items-center gap-2">
        <MascotCompanion stage={stage} mood={mood} size={192} neglectedCategory={neglectedCategory(habits)} />
        <Link href="/kovu" className="pixel-font text-xs underline">
          View Kovu →
        </Link>
      </section>
      <section>
        <h1 className="text-2xl font-semibold mb-4">Today&apos;s habits</h1>
        <HabitList />
      </section>
    </main>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- src/app/page.test.tsx`
Expected: PASS.

- [ ] **Step 5: Write the failing tests for Dashboard**

In `src/app/dashboard/page.test.tsx`, replace the whole file:

```tsx
import { render, screen } from "@testing-library/react";
import DashboardPage from "./page";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn((_db: unknown, name: string) => name),
  getDocs: jest.fn((name: string) => {
    if (name === "habits") {
      return Promise.resolve({
        docs: [
          { data: () => ({ id: "a", categoryId: "health", currentStreak: 10 }) },
          { data: () => ({ id: "b", categoryId: "learning", currentStreak: 8 }) },
        ],
      });
    }
    return Promise.resolve({ docs: [] });
  }),
}));
jest.mock("@/lib/firestore/userProgress", () => ({
  getUserProgress: jest.fn().mockResolvedValue({
    totalPoints: 450,
    overallLevel: 5,
    pointsByCategory: {},
    levelByCategory: {},
    streakFreezes: 0,
  }),
}));

describe("DashboardPage", () => {
  it("renders a mini mascot status indicator in a header strip above the milestones", async () => {
    render(<DashboardPage />);
    const sprite = await screen.findByTestId("mascot-sprite");
    const heading = screen.getByText("Milestones");
    expect(sprite.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("passes the neglected category to the mascot as a badge", async () => {
    render(<DashboardPage />);
    const badge = await screen.findByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("data-category", "learning");
  });

  it("derives the mascot's stage and mood from real progress and habit data, not hardcoded values", async () => {
    render(<DashboardPage />);
    const sprite = await screen.findByTestId("mascot-sprite");
    expect(sprite).toHaveAttribute("data-stage", "young_lion");
    expect(sprite).toHaveAttribute("data-mood", "energetic");
  });
});
```

- [ ] **Step 6: Run the tests to verify the new one fails**

Run: `npm test -- src/app/dashboard/page.test.tsx`
Expected: FAIL — `data-stage` is `"cub"` not `"young_lion"`.

- [ ] **Step 7: Update `dashboard/page.tsx`**

Replace the full contents of `src/app/dashboard/page.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import { MilestonePath } from "@/components/MilestonePath";
import { PointsTrendChart, type DailyPoints } from "@/components/PointsTrendChart";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { computeMilestoneProgress } from "@/lib/gamification/milestones";
import { neglectedCategory, stageForLevel, moodForHabits } from "@/lib/mascot/mascotState";
import type { Habit, HabitCheckIn, Milestone, UserProgress } from "@/lib/types";

export default function DashboardPage() {
  const [checkIns, setCheckIns] = useState<HabitCheckIn[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [habitsById, setHabitsById] = useState<Record<string, Habit>>({});
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);

  useEffect(() => {
    async function load() {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const [checkInsSnap, milestonesSnap, habitsSnap, fetchedProgress] = await Promise.all([
        getDocs(collection(db, "checkIns")),
        getDocs(collection(db, "milestones")),
        getDocs(collection(db, "habits")),
        getUserProgress(),
      ]);

      setCheckIns(checkInsSnap.docs.map((d) => d.data() as HabitCheckIn));
      setMilestones(milestonesSnap.docs.map((d) => d.data() as Milestone));

      const byId: Record<string, Habit> = {};
      habitsSnap.docs.forEach((d) => {
        const habit = d.data() as Habit;
        byId[habit.id] = habit;
      });
      setHabitsById(byId);
      setUserProgress(fetchedProgress);
    }
    load();
  }, []);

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

  const habitsList = Object.values(habitsById);
  const neglected = neglectedCategory(habitsList);
  const stage = userProgress ? stageForLevel(userProgress.overallLevel) : "cub";
  const mood = moodForHabits(habitsList);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8 pb-24">
      <section className="flex items-center gap-3">
        <MascotCompanion stage={stage} mood={mood} size={48} neglectedCategory={neglected} />
        <span className="text-sm text-gray-500">Kovu is watching your progress</span>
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

- [ ] **Step 8: Run the tests to verify they pass**

Run: `npm test -- src/app/dashboard/page.test.tsx`
Expected: PASS.

- [ ] **Step 9: Run the full test suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add src/app/page.tsx src/app/page.test.tsx src/app/dashboard/page.tsx src/app/dashboard/page.test.tsx
git commit -m "fix: derive mascot stage and mood from real progress data instead of hardcoded values"
```

---

### Task 6: New `/kovu` mascot detail screen

**Files:**
- Create: `src/app/kovu/page.tsx`
- Test: `src/app/kovu/page.test.tsx`

**Interfaces:**
- Consumes: `getUserProgress()` (existing), `stageForLevel()` (existing), `MascotCompanion` (existing, its `justLeveledUp` prop already renders the full banner + level-up sprite sheet — this task just gives it a bigger `size` and full-screen placement instead of the small inline use on Home/Dashboard).
- Produces: route `/kovu`, already linked from Home (Task 5, Step 3).

Level-up detection: compares the fetched `overallLevel` against a value cached in `localStorage` under `"kovu:lastSeenLevel"`. Higher fetched level → show the celebration once, then update the cached value. Absent key (first-ever visit) is treated as "no celebration," not a level-up.

- [ ] **Step 1: Write the failing tests**

Create `src/app/kovu/page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import KovuPage from "./page";

jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined),
}));

const mockGetUserProgress = jest.fn();
jest.mock("@/lib/firestore/userProgress", () => ({
  getUserProgress: () => mockGetUserProgress(),
}));

describe("KovuPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockGetUserProgress.mockReset();
  });

  it("shows the mascot's stage, level, and points from real progress data", async () => {
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 450,
      overallLevel: 5,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    const sprite = await screen.findByTestId("mascot-sprite");
    expect(sprite).toHaveAttribute("data-stage", "young_lion");
    expect(screen.getByTestId("kovu-level")).toHaveTextContent("Level 5");
    expect(screen.getByTestId("kovu-points")).toHaveTextContent("450 pts");
  });

  it("does not show a level-up celebration on a first-ever visit", async () => {
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 0,
      overallLevel: 1,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    await screen.findByTestId("mascot-sprite");
    expect(screen.queryByTestId("mascot-levelup-banner")).not.toBeInTheDocument();
  });

  it("shows a level-up celebration when the fetched level is higher than the last seen level", async () => {
    window.localStorage.setItem("kovu:lastSeenLevel", "4");
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 500,
      overallLevel: 5,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    expect(await screen.findByTestId("mascot-levelup-banner")).toBeInTheDocument();
  });

  it("does not show a level-up celebration when the level matches what was last seen", async () => {
    window.localStorage.setItem("kovu:lastSeenLevel", "5");
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 500,
      overallLevel: 5,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    await screen.findByTestId("mascot-sprite");
    expect(screen.queryByTestId("mascot-levelup-banner")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/app/kovu/page.test.tsx`
Expected: FAIL — `Cannot find module './page'` (route doesn't exist yet).

- [ ] **Step 3: Create `src/app/kovu/page.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { stageForLevel } from "@/lib/mascot/mascotState";
import type { UserProgress } from "@/lib/types";

const LAST_SEEN_LEVEL_KEY = "kovu:lastSeenLevel";

export default function KovuPage() {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [justLeveledUp, setJustLeveledUp] = useState(false);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      const fetched = await getUserProgress();

      const raw = window.localStorage.getItem(LAST_SEEN_LEVEL_KEY);
      const lastSeen = raw === null ? fetched.overallLevel : Number(raw);
      if (fetched.overallLevel > lastSeen) {
        setJustLeveledUp(true);
      }
      window.localStorage.setItem(LAST_SEEN_LEVEL_KEY, String(fetched.overallLevel));

      setProgress(fetched);
    })();
  }, []);

  if (!progress) return null;

  const stage = stageForLevel(progress.overallLevel);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col items-center gap-6 pb-24">
      <Link href="/" className="pixel-font text-xs self-start underline">
        ← Home
      </Link>
      <MascotCompanion stage={stage} mood="content" size={256} justLeveledUp={justLeveledUp} />
      <div className="pixel-font text-center flex flex-col gap-2">
        <p data-testid="kovu-level">Level {progress.overallLevel}</p>
        <p data-testid="kovu-points">{progress.totalPoints} pts</p>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- src/app/kovu/page.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run the full test suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/kovu/page.tsx src/app/kovu/page.test.tsx
git commit -m "feat: add dedicated Kovu mascot/level-up screen"
```

---

## Manual verification (after all tasks)

Once all 6 tasks are committed, start the dev server and walk through the golden path in a browser:

1. `/tasks` → toggle to "Habit", fill the form, submit → confirm no console errors (the singleton `userProgress` doc may not exist yet on a fresh Firestore project; `getUserProgress()` already handles that via `defaultProgress()`).
2. `/` → confirm the new habit's icon and category chip render on its `HabitCard`-equivalent (via `HabitList`), and the mascot no longer always shows "Cub"/idle regardless of real level.
3. Tap "View Kovu →" → confirm `/kovu` renders level/points and the large sprite.
4. `/dashboard` → confirm the mini mascot also reflects real stage/mood.

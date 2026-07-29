# Kovu Bonus Tasks & Daily Boosted Habit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add time-limited bonus tasks (extra points if completed before a
deadline, formula-driven so the user never has to hand-set a point value)
and a daily boosted habit (one recurring habit earns double points each day,
weighted toward neglected habits) to Kovu's existing gamification system.

**Architecture:** Two new pure-logic modules follow the existing
`src/lib/gamification/*.ts` pattern (`bonusTasks.ts`, `dailyBoost.ts`), one
new Firestore module (`src/lib/firestore/dailyBoost.ts`) follows the existing
`src/lib/firestore/*.ts` pattern, and both wire into the existing
`tasks.ts`/`checkInFlow.ts` orchestration functions rather than introducing
a new abstraction layer. Two new presentational components
(`BonusCountdown`, `AddTaskForm`) plug into the existing `TaskList.tsx`.

**Tech Stack:** Next.js (custom fork — see `AGENTS.md`, not relevant here
since no Next.js-specific APIs are touched, only React components and
`src/lib`), TypeScript (`strict: true`), Firebase/Firestore client SDK,
Jest + ts-jest + React Testing Library, Firestore emulator for
Firestore-layer tests.

## Global Constraints

- TypeScript strict mode is on (`tsconfig.json`) — no implicit `any`, handle
  all `null`/`undefined` cases explicitly.
- Firestore-layer tests run against the emulator: set
  `process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080"` in `beforeAll`,
  and add the `@jest-environment node` docblock at the top of the file
  (Firestore's client SDK needs real Node globals jsdom doesn't provide).
- The emulator is **not reset between tests** — every new test must use a
  date string (`"YYYY-MM-DD"`) not already used by another test in the
  suite, since `dailyBoosts` docs are keyed by date alone and would
  otherwise collide across tests.
- Component tests use React Testing Library (`@testing-library/react`),
  default jsdom environment, following `HabitCard.test.tsx`'s pattern.
- Category IDs are the fixed union in `src/lib/types.ts`
  (`CategoryId`) — don't invent new category values.
- No visual/pixel-art styling — this plan produces plain, functional
  markup only. The concurrent visual redesign (on a separate branch) owns
  presentation.

---

### Task 1: Bonus task point formula

**Files:**
- Modify: `src/lib/types.ts` — add bonus fields to `TaskItem`
- Create: `src/lib/gamification/bonusTasks.ts`
- Test: `src/lib/gamification/bonusTasks.test.ts`

**Interfaces:**
- Produces: `BonusDifficulty = "small" | "medium" | "large"`,
  `DIFFICULTY_BASE_POINTS: Record<BonusDifficulty, number>`,
  `deadlineBonusPoints(createdAt: string, deadline: string): number`,
  `computeBonusPoints(difficulty: BonusDifficulty, createdAt: string, deadline: string): number`,
  `isBonusExpired(task: TaskItem, now: string): boolean`
- Consumes: `TaskItem` from `@/lib/types`

- [ ] **Step 1: Add bonus fields to `TaskItem` in `src/lib/types.ts`**

Replace the existing `TaskItem` interface:

```ts
export interface TaskItem {
  id: string;
  categoryId: CategoryId | null;
  name: string;
  done: boolean;
  createdAt: string;
}
```

with:

```ts
export interface TaskItem {
  id: string;
  categoryId: CategoryId | null;
  name: string;
  done: boolean;
  createdAt: string; // ISO date
  bonus?: boolean;
  difficulty?: "small" | "medium" | "large" | null;
  deadline?: string | null; // ISO datetime, set when bonus is true
  bonusPoints?: number | null; // computed once at creation, stored
  bonusPointsAwarded?: boolean; // true once completion has granted bonusPoints
}
```

- [ ] **Step 2: Write the failing test for the formula**

Create `src/lib/gamification/bonusTasks.test.ts`:

```ts
import {
  DIFFICULTY_BASE_POINTS,
  computeBonusPoints,
  deadlineBonusPoints,
  isBonusExpired,
} from "./bonusTasks";
import type { TaskItem } from "@/lib/types";

function bonusTask(overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id: "t1",
    categoryId: "projects",
    name: "Finish the mix",
    done: false,
    createdAt: "2026-07-20T00:00:00.000Z",
    bonus: true,
    difficulty: "medium",
    deadline: "2026-07-25T00:00:00.000Z",
    bonusPoints: 40,
    bonusPointsAwarded: false,
    ...overrides,
  };
}

describe("deadlineBonusPoints", () => {
  it("awards 0 bonus for a deadline at creation time", () => {
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-07-20T00:00:00.000Z")).toBe(0);
  });

  it("scales at 5 points per full day until the deadline", () => {
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-07-21T00:00:00.000Z")).toBe(5);
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-07-23T00:00:00.000Z")).toBe(15);
  });

  it("caps at 40 bonus points for long deadlines", () => {
    expect(deadlineBonusPoints("2026-07-20T00:00:00.000Z", "2026-08-20T00:00:00.000Z")).toBe(40);
  });
});

describe("computeBonusPoints", () => {
  it("sums the difficulty base and the deadline bonus", () => {
    // small (10) + 1 day (5) = 15
    expect(computeBonusPoints("small", "2026-07-20T00:00:00.000Z", "2026-07-21T00:00:00.000Z")).toBe(15);
    // large (50) + capped 10 days (40) = 90
    expect(computeBonusPoints("large", "2026-07-20T00:00:00.000Z", "2026-08-20T00:00:00.000Z")).toBe(90);
  });

  it("matches DIFFICULTY_BASE_POINTS for a same-instant deadline", () => {
    expect(computeBonusPoints("medium", "2026-07-20T00:00:00.000Z", "2026-07-20T00:00:00.000Z")).toBe(
      DIFFICULTY_BASE_POINTS.medium
    );
  });
});

describe("isBonusExpired", () => {
  it("is false before the deadline", () => {
    const task = bonusTask({ deadline: "2026-07-25T00:00:00.000Z" });
    expect(isBonusExpired(task, "2026-07-24T23:59:59.000Z")).toBe(false);
  });

  it("is true after the deadline when not done", () => {
    const task = bonusTask({ deadline: "2026-07-25T00:00:00.000Z", done: false });
    expect(isBonusExpired(task, "2026-07-26T00:00:00.000Z")).toBe(true);
  });

  it("is false after the deadline when already done", () => {
    const task = bonusTask({ deadline: "2026-07-25T00:00:00.000Z", done: true });
    expect(isBonusExpired(task, "2026-07-26T00:00:00.000Z")).toBe(false);
  });

  it("is false for a non-bonus task regardless of dates", () => {
    const task = bonusTask({ bonus: false, deadline: null });
    expect(isBonusExpired(task, "2026-07-26T00:00:00.000Z")).toBe(false);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx jest src/lib/gamification/bonusTasks.test.ts`
Expected: FAIL with "Cannot find module './bonusTasks'"

- [ ] **Step 4: Implement `src/lib/gamification/bonusTasks.ts`**

```ts
import type { TaskItem } from "@/lib/types";

export type BonusDifficulty = "small" | "medium" | "large";

export const DIFFICULTY_BASE_POINTS: Record<BonusDifficulty, number> = {
  small: 10,
  medium: 25,
  large: 50,
};

const DAY_MS = 24 * 60 * 60 * 1000;
const POINTS_PER_DAY = 5;
const MAX_DEADLINE_BONUS_POINTS = 40;

export function deadlineBonusPoints(createdAt: string, deadline: string): number {
  const daysUntilDeadline =
    (new Date(deadline).getTime() - new Date(createdAt).getTime()) / DAY_MS;
  const raw = Math.floor(Math.max(0, daysUntilDeadline) * POINTS_PER_DAY);
  return Math.min(raw, MAX_DEADLINE_BONUS_POINTS);
}

export function computeBonusPoints(
  difficulty: BonusDifficulty,
  createdAt: string,
  deadline: string
): number {
  return DIFFICULTY_BASE_POINTS[difficulty] + deadlineBonusPoints(createdAt, deadline);
}

export function isBonusExpired(task: TaskItem, now: string): boolean {
  return Boolean(task.bonus) && !task.done && task.deadline != null && now > task.deadline;
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx jest src/lib/gamification/bonusTasks.test.ts`
Expected: PASS (11 tests)

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/gamification/bonusTasks.ts src/lib/gamification/bonusTasks.test.ts
git commit -m "feat: add bonus task point formula and expiry check"
```

---

### Task 2: Bonus task creation and completion in `tasks.ts`

**Files:**
- Modify: `src/lib/firestore/tasks.ts`
- Modify: `src/lib/firestore/tasks.test.ts`

**Interfaces:**
- Consumes: `computeBonusPoints`, `isBonusExpired`, `BonusDifficulty` from
  `@/lib/gamification/bonusTasks` (Task 1); `applyCheckInPoints` from
  `@/lib/gamification/points`; `getUserProgress`, `saveUserProgress` from
  `./userProgress`
- Produces: `CreateTaskItemInput` gains `bonus?`, `difficulty?`, `deadline?`;
  `createTaskItem` throws when bonus fields are inconsistent; `toggleTaskDone`
  awards/reverses `bonusPoints` into `UserProgress`

- [ ] **Step 1: Write the failing tests**

Replace `src/lib/firestore/tasks.test.ts` with:

```ts
/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { createTaskItem, toggleTaskDone } from "./tasks";
import { getUserProgress } from "./userProgress";
import { computeBonusPoints } from "@/lib/gamification/bonusTasks";

describe("tasks Firestore module", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080";
  });

  it("creates a task item that starts undone", async () => {
    const task = await createTaskItem({ categoryId: "projects", name: "Publish the EP" });
    expect(task.done).toBe(false);
    expect(task.id).toBeTruthy();
  });

  it("toggles a task item to done", async () => {
    const task = await createTaskItem({ categoryId: "career_outreach", name: "Send outreach email" });
    const updated = await toggleTaskDone(task.id, true);
    expect(updated.done).toBe(true);
  });

  it("creates a bonus task with a computed bonusPoints value", async () => {
    const createdBefore = Date.now();
    const deadline = new Date(createdBefore + 3 * 24 * 60 * 60 * 1000).toISOString();
    const task = await createTaskItem({
      categoryId: "projects",
      name: "Master the single",
      bonus: true,
      difficulty: "medium",
      deadline,
    });
    expect(task.bonus).toBe(true);
    expect(task.difficulty).toBe("medium");
    expect(task.deadline).toBe(deadline);
    expect(task.bonusPoints).toBe(computeBonusPoints("medium", task.createdAt, deadline));
    expect(task.bonusPointsAwarded).toBe(false);
  });

  it("throws when creating a bonus task without a category", async () => {
    await expect(
      createTaskItem({
        categoryId: null,
        name: "Uncategorized bonus",
        bonus: true,
        difficulty: "small",
        deadline: new Date().toISOString(),
      })
    ).rejects.toThrow(/category/i);
  });

  it("throws when creating a bonus task without difficulty or deadline", async () => {
    await expect(
      createTaskItem({ categoryId: "projects", name: "Missing fields", bonus: true })
    ).rejects.toThrow();
  });

  it("awards bonus points when completing a bonus task before its deadline", async () => {
    const before = await getUserProgress();
    const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const task = await createTaskItem({
      categoryId: "projects",
      name: "Finish the mix",
      bonus: true,
      difficulty: "small",
      deadline,
    });

    const completed = await toggleTaskDone(task.id, true);
    expect(completed.bonusPointsAwarded).toBe(true);

    const after = await getUserProgress();
    expect(after.totalPoints).toBe(before.totalPoints + task.bonusPoints!);
    expect(after.pointsByCategory.projects).toBe(before.pointsByCategory.projects + task.bonusPoints!);
  });

  it("does not award points when completing a bonus task after its deadline", async () => {
    const before = await getUserProgress();
    // Deadline already in the past relative to "now" at completion time.
    const task = await createTaskItem({
      categoryId: "projects",
      name: "Missed the window",
      bonus: true,
      difficulty: "small",
      deadline: "2020-01-01T00:00:00.000Z",
    });

    const completed = await toggleTaskDone(task.id, true);
    expect(completed.bonusPointsAwarded).toBe(false);

    const after = await getUserProgress();
    expect(after.totalPoints).toBe(before.totalPoints);
  });

  it("reverses bonus points when un-completing a bonus task that had been awarded", async () => {
    const before = await getUserProgress();
    const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const task = await createTaskItem({
      categoryId: "health",
      name: "Hit the gym 3x",
      bonus: true,
      difficulty: "small",
      deadline,
    });

    await toggleTaskDone(task.id, true);
    const uncompleted = await toggleTaskDone(task.id, false);
    expect(uncompleted.bonusPointsAwarded).toBe(false);

    const after = await getUserProgress();
    expect(after.totalPoints).toBe(before.totalPoints);
    expect(after.pointsByCategory.health).toBe(before.pointsByCategory.health);
  });
});
```

- [ ] **Step 2: Run the tests to verify the new ones fail**

Run: `npx jest src/lib/firestore/tasks.test.ts`
Expected: the first two (pre-existing) tests PASS; the five new bonus tests
FAIL (bonus fields not yet handled).

- [ ] **Step 3: Implement the changes in `src/lib/firestore/tasks.ts`**

Replace the full file contents:

```ts
import { collection, doc, getDoc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { computeBonusPoints, isBonusExpired, type BonusDifficulty } from "@/lib/gamification/bonusTasks";
import { applyCheckInPoints } from "@/lib/gamification/points";
import { getUserProgress, saveUserProgress } from "./userProgress";
import type { CategoryId, TaskItem } from "@/lib/types";

const TASKS_COLLECTION = "tasks";

export interface CreateTaskItemInput {
  categoryId: CategoryId | null;
  name: string;
  bonus?: boolean;
  difficulty?: BonusDifficulty;
  deadline?: string; // ISO datetime, required when bonus is true
}

export async function createTaskItem(input: CreateTaskItemInput): Promise<TaskItem> {
  const bonus = input.bonus ?? false;

  if (bonus && !input.categoryId) {
    throw new Error("Bonus tasks require a category so their points have somewhere to go.");
  }
  if (bonus && (!input.difficulty || !input.deadline)) {
    throw new Error("Bonus tasks require a difficulty and a deadline.");
  }

  const db = getFirestoreClient();
  const ref = doc(collection(db, TASKS_COLLECTION));
  const createdAt = new Date().toISOString();

  const task: TaskItem = {
    id: ref.id,
    categoryId: input.categoryId,
    name: input.name,
    done: false,
    createdAt,
    bonus,
    difficulty: bonus ? input.difficulty! : null,
    deadline: bonus ? input.deadline! : null,
    bonusPoints: bonus ? computeBonusPoints(input.difficulty!, createdAt, input.deadline!) : null,
    bonusPointsAwarded: false,
  };
  await setDoc(ref, task);
  return task;
}

export async function toggleTaskDone(taskId: string, done: boolean): Promise<TaskItem> {
  const db = getFirestoreClient();
  const ref = doc(db, TASKS_COLLECTION, taskId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error(`Task ${taskId} not found`);
  const task = snap.data() as TaskItem;

  let bonusPointsAwarded = task.bonusPointsAwarded ?? false;

  if (task.bonus && done && !task.done) {
    const now = new Date().toISOString();
    if (!isBonusExpired(task, now) && task.bonusPoints && task.categoryId) {
      const progress = await getUserProgress();
      await saveUserProgress(applyCheckInPoints(progress, task.categoryId, task.bonusPoints));
      bonusPointsAwarded = true;
    }
  } else if (task.bonus && !done && task.done && bonusPointsAwarded && task.categoryId) {
    const progress = await getUserProgress();
    await saveUserProgress(applyCheckInPoints(progress, task.categoryId, -(task.bonusPoints ?? 0)));
    bonusPointsAwarded = false;
  }

  const updated: TaskItem = { ...task, done, bonusPointsAwarded };
  await setDoc(ref, updated);
  return updated;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/lib/firestore/tasks.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/firestore/tasks.ts src/lib/firestore/tasks.test.ts
git commit -m "feat: award and reverse bonus points on bonus task completion"
```

---

### Task 3: Daily boosted habit picker (pure logic)

**Files:**
- Modify: `src/lib/types.ts` — add `DailyBoost`
- Create: `src/lib/gamification/dailyBoost.ts`
- Test: `src/lib/gamification/dailyBoost.test.ts`

**Interfaces:**
- Consumes: `Habit` from `@/lib/types`
- Produces: `DailyBoost { date: string; habitId: string }` (in `types.ts`),
  `BOOST_MULTIPLIER: number`,
  `pickBoostedHabit(habits: Habit[], random?: () => number): string`

- [ ] **Step 1: Add `DailyBoost` to `src/lib/types.ts`**

Append to `src/lib/types.ts`:

```ts
export interface DailyBoost {
  date: string; // "YYYY-MM-DD"
  habitId: string;
}
```

- [ ] **Step 2: Write the failing test**

Create `src/lib/gamification/dailyBoost.test.ts`:

```ts
import { BOOST_MULTIPLIER, pickBoostedHabit } from "./dailyBoost";
import type { Habit } from "@/lib/types";

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "h1",
    categoryId: "health",
    name: "Walk",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

// Deterministic PRNG (mulberry32) so weighting tests are reproducible
// instead of relying on real Math.random.
function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("BOOST_MULTIPLIER", () => {
  it("is 2x", () => {
    expect(BOOST_MULTIPLIER).toBe(2);
  });
});

describe("pickBoostedHabit", () => {
  it("throws for an empty habit list", () => {
    expect(() => pickBoostedHabit([])).toThrow();
  });

  it("picks the only habit when there is exactly one", () => {
    const h = habit({ id: "only" });
    expect(pickBoostedHabit([h])).toBe("only");
  });

  it("picks the lowest-weighted-roll habit deterministically given an injected random function", () => {
    // habitA: streak 0 -> weight 1; habitB: streak 9 -> weight 0.1; total 1.1
    const habitA = habit({ id: "a", currentStreak: 0 });
    const habitB = habit({ id: "b", currentStreak: 9 });

    // random() = 0 lands in habitA's slice (rolls 0 <= weightA).
    expect(pickBoostedHabit([habitA, habitB], () => 0)).toBe("a");
    // random() near 1 lands past habitA's slice, into habitB's.
    expect(pickBoostedHabit([habitA, habitB], () => 0.999999)).toBe("b");
  });

  it("weights selection toward lower-streak (more neglected) habits over many trials", () => {
    const neglected = habit({ id: "neglected", currentStreak: 0 }); // weight 1
    const consistent = habit({ id: "consistent", currentStreak: 9 }); // weight 0.1
    const random = seededRandom(42);

    let neglectedCount = 0;
    const trials = 2000;
    for (let i = 0; i < trials; i++) {
      if (pickBoostedHabit([neglected, consistent], random) === "neglected") neglectedCount++;
    }

    // Expected ratio ~ 1 / 1.1 ≈ 0.909; allow a wide but meaningful tolerance.
    const ratio = neglectedCount / trials;
    expect(ratio).toBeGreaterThan(0.8);
    expect(ratio).toBeLessThan(0.98);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx jest src/lib/gamification/dailyBoost.test.ts`
Expected: FAIL with "Cannot find module './dailyBoost'"

- [ ] **Step 4: Implement `src/lib/gamification/dailyBoost.ts`**

```ts
import type { Habit } from "@/lib/types";

export const BOOST_MULTIPLIER = 2;

export function pickBoostedHabit(habits: Habit[], random: () => number = Math.random): string {
  if (habits.length === 0) {
    throw new Error("Cannot pick a boosted habit from an empty list");
  }

  const weights = habits.map((h) => 1 / (h.currentStreak + 1));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  let roll = random() * totalWeight;
  for (let i = 0; i < habits.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return habits[i].id;
  }
  return habits[habits.length - 1].id;
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx jest src/lib/gamification/dailyBoost.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/gamification/dailyBoost.ts src/lib/gamification/dailyBoost.test.ts
git commit -m "feat: add weighted-random daily boosted habit picker"
```

---

### Task 4: Daily boost Firestore persistence

**Files:**
- Create: `src/lib/firestore/dailyBoost.ts`
- Test: `src/lib/firestore/dailyBoost.test.ts`

**Interfaces:**
- Consumes: `pickBoostedHabit` from `@/lib/gamification/dailyBoost` (Task 3);
  `Habit`, `DailyBoost` from `@/lib/types`
- Produces: `getDailyBoost(date: string): Promise<DailyBoost | null>`,
  `getOrCreateDailyBoost(date: string, habits: Habit[]): Promise<DailyBoost>`

- [ ] **Step 1: Write the failing test**

Create `src/lib/firestore/dailyBoost.test.ts`:

```ts
/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { getDailyBoost, getOrCreateDailyBoost } from "./dailyBoost";
import { createHabit } from "./habits";

describe("dailyBoost Firestore module", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080";
  });

  it("returns null for a date with no boost yet", async () => {
    const result = await getDailyBoost("2026-09-01");
    expect(result).toBeNull();
  });

  it("creates and persists a daily boost when none exists", async () => {
    const habitA = await createHabit({
      categoryId: "health",
      name: "Stretch",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });

    const boost = await getOrCreateDailyBoost("2026-09-02", [habitA]);
    expect(boost.habitId).toBe(habitA.id);
    expect(boost.date).toBe("2026-09-02");

    const fetched = await getDailyBoost("2026-09-02");
    expect(fetched).toEqual(boost);
  });

  it("returns the existing boost on subsequent calls for the same date, ignoring the new habit list", async () => {
    const habitA = await createHabit({
      categoryId: "health",
      name: "Read",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    const first = await getOrCreateDailyBoost("2026-09-03", [habitA]);

    const habitB = await createHabit({
      categoryId: "learning",
      name: "Study",
      kind: "positive",
      pointValue: 5,
      reminderTime: null,
    });
    const second = await getOrCreateDailyBoost("2026-09-03", [habitB]);

    expect(second.habitId).toBe(first.habitId);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/lib/firestore/dailyBoost.test.ts`
Expected: FAIL with "Cannot find module './dailyBoost'"

- [ ] **Step 3: Implement `src/lib/firestore/dailyBoost.ts`**

```ts
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { pickBoostedHabit } from "@/lib/gamification/dailyBoost";
import type { DailyBoost, Habit } from "@/lib/types";

const DAILY_BOOSTS_COLLECTION = "dailyBoosts";

export async function getDailyBoost(date: string): Promise<DailyBoost | null> {
  const db = getFirestoreClient();
  const ref = doc(db, DAILY_BOOSTS_COLLECTION, date);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as DailyBoost) : null;
}

export async function getOrCreateDailyBoost(date: string, habits: Habit[]): Promise<DailyBoost> {
  const existing = await getDailyBoost(date);
  if (existing) return existing;

  const db = getFirestoreClient();
  const ref = doc(db, DAILY_BOOSTS_COLLECTION, date);
  const boost: DailyBoost = { date, habitId: pickBoostedHabit(habits) };
  await setDoc(ref, boost);
  return boost;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx jest src/lib/firestore/dailyBoost.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/firestore/dailyBoost.ts src/lib/firestore/dailyBoost.test.ts
git commit -m "feat: persist and read a stable daily boosted habit per date"
```

---

### Task 5: Wire the boost multiplier into check-in/check-out

**Files:**
- Modify: `src/lib/firestore/checkInFlow.ts`
- Modify: `src/lib/firestore/checkInFlow.test.ts`

**Interfaces:**
- Consumes: `getDailyBoost`, `getOrCreateDailyBoost` from `./dailyBoost`
  (Task 4); `BOOST_MULTIPLIER` from `@/lib/gamification/dailyBoost` (Task 3)
- Produces: `performCheckIn` and `performCheckOut` unchanged in signature;
  internally apply/reverse `BOOST_MULTIPLIER` when the checked-in habit is
  that date's boosted habit

- [ ] **Step 1: Write the failing tests**

`loadAllHabitsById()` inside `performCheckIn` queries *every* habit doc in
the emulator, not just the ones this test creates — and `UserProgress` is a
single shared singleton doc accumulating points across every test in the
file. So the boosted-habit pick can't be left to chance (there may be other
habits already in the emulator from earlier tests) and point assertions
must be deltas from a captured baseline, not absolute values. Pre-seed the
`dailyBoosts` doc directly so the boosted habit for the test's date is
pinned regardless of what else exists.

Add to `src/lib/firestore/checkInFlow.test.ts`, inside the existing
`describe("performCheckIn", ...)` block (after the existing tests, before
its closing `});`):

```ts
  it("doubles points when checking in that date's boosted habit", async () => {
    const habit = await createHabit({
      categoryId: "health",
      name: "Cold shower",
      kind: "positive",
      pointValue: 10,
      reminderTime: null,
    });

    // Pin the boost directly so this test doesn't depend on which habits
    // other tests have already created in the shared emulator.
    const db = getFirestoreClient();
    await setDoc(doc(db, "dailyBoosts", "2026-08-10"), { date: "2026-08-10", habitId: habit.id });

    const before = await getUserProgress();
    const result = await performCheckIn(habit.id, "2026-08-10");

    expect(result.progress.totalPoints - before.totalPoints).toBe(20);
    expect(result.progress.pointsByCategory.health - before.pointsByCategory.health).toBe(20);
  });

  it("reverses the doubled points when checking out a boosted habit", async () => {
    const habit = await createHabit({
      categoryId: "learning",
      name: "Read 10 pages",
      kind: "positive",
      pointValue: 10,
      reminderTime: null,
    });

    const db = getFirestoreClient();
    await setDoc(doc(db, "dailyBoosts", "2026-08-11"), { date: "2026-08-11", habitId: habit.id });

    const before = await getUserProgress();
    await performCheckIn(habit.id, "2026-08-11");
    const after = await performCheckOut(habit.id, "2026-08-11");

    expect(after.progress.totalPoints).toBe(before.totalPoints);
    expect(after.progress.pointsByCategory.learning).toBe(before.pointsByCategory.learning);
  });
```

Update the imports at the top of the file to also pull in
`performCheckOut`, `getUserProgress`, and direct Firestore access for the
pre-seeding step above:

```ts
import { doc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { performCheckIn, performCheckOut } from "./checkInFlow";
import { createHabit } from "./habits";
import { createMilestone } from "./milestones";
import { getUserProgress } from "./userProgress";
```

- [ ] **Step 2: Run the tests to verify the new ones fail**

Run: `npx jest src/lib/firestore/checkInFlow.test.ts`
Expected: the pre-existing tests PASS; the two new tests FAIL (points not
yet doubled — `totalPoints` would be `10` instead of `20`).

- [ ] **Step 3: Implement the changes in `src/lib/firestore/checkInFlow.ts`**

Update the imports at the top of the file:

```ts
import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { checkInHabit, checkOutHabit } from "./habits";
import { listMilestones, markMilestoneAchieved } from "./milestones";
import { getUserProgress, saveUserProgress } from "./userProgress";
import { getDailyBoost, getOrCreateDailyBoost } from "./dailyBoost";
import { computeMilestoneProgress } from "@/lib/gamification/milestones";
import { applyCheckInPoints, levelForPoints } from "@/lib/gamification/points";
import { BOOST_MULTIPLIER } from "@/lib/gamification/dailyBoost";
import type { Badge, Habit, UserProgress } from "@/lib/types";
```

In `performCheckIn`, replace:

```ts
  const habitsById = await loadAllHabitsById();
  habitsById[habit.id] = habit;

  let progress = applyCheckInPoints(startingProgress, habit.categoryId, habit.pointValue);
```

with:

```ts
  const habitsById = await loadAllHabitsById();
  habitsById[habit.id] = habit;

  const boost = await getOrCreateDailyBoost(date, Object.values(habitsById));
  const effectivePointValue =
    boost.habitId === habit.id ? habit.pointValue * BOOST_MULTIPLIER : habit.pointValue;

  let progress = applyCheckInPoints(startingProgress, habit.categoryId, effectivePointValue);
```

Replace the full `performCheckOut` function with:

```ts
export async function performCheckOut(
  habitId: string,
  date: string
): Promise<{ habit: Habit; progress: UserProgress }> {
  const { habit, removed } = await checkOutHabit(habitId, date);

  if (!removed) {
    const progress = await getUserProgress();
    return { habit, progress };
  }

  const startingProgress = await getUserProgress();
  const boost = await getDailyBoost(date);
  const effectivePointValue =
    boost?.habitId === habit.id ? habit.pointValue * BOOST_MULTIPLIER : habit.pointValue;
  const progress = applyCheckInPoints(startingProgress, habit.categoryId, -effectivePointValue);
  await saveUserProgress(progress);

  return { habit, progress };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/lib/firestore/checkInFlow.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/firestore/checkInFlow.ts src/lib/firestore/checkInFlow.test.ts
git commit -m "feat: apply the daily boost multiplier to check-in and check-out points"
```

---

### Task 6: `BonusCountdown` component

**Files:**
- Create: `src/components/BonusCountdown.tsx`
- Test: `src/components/BonusCountdown.test.tsx`

**Interfaces:**
- Produces: `<BonusCountdown deadline={string} now?={() => number} />` — a
  `<span data-testid="bonus-countdown">` showing a live-updating "time left"
  string, or "Expired" once the deadline has passed. Consumed by Task 7's
  `TaskList.tsx`.

- [ ] **Step 1: Write the failing test**

Create `src/components/BonusCountdown.test.tsx`:

```tsx
import { render, screen, act } from "@testing-library/react";
import { BonusCountdown } from "./BonusCountdown";

describe("BonusCountdown", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-25T12:00:00.000Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows days and hours left for a far-future deadline", () => {
    render(<BonusCountdown deadline="2026-07-28T18:00:00.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("3d 6h left");
  });

  it("shows minutes left for a deadline under an hour away", () => {
    render(<BonusCountdown deadline="2026-07-25T12:45:00.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("45m left");
  });

  it("shows Expired once the deadline has passed", () => {
    render(<BonusCountdown deadline="2026-07-25T11:00:00.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("Expired");
  });

  it("updates live as time advances past the deadline", () => {
    render(<BonusCountdown deadline="2026-07-25T12:00:30.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("0m left");

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("Expired");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/BonusCountdown.test.tsx`
Expected: FAIL with "Cannot find module './BonusCountdown'"

- [ ] **Step 3: Implement `src/components/BonusCountdown.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";

interface BonusCountdownProps {
  deadline: string; // ISO datetime
  now?: () => number; // injectable clock for testing; defaults to Date.now
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return "Expired";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

export function BonusCountdown({ deadline, now = Date.now }: BonusCountdownProps) {
  const [remainingMs, setRemainingMs] = useState(() => new Date(deadline).getTime() - now());

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingMs(new Date(deadline).getTime() - now());
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline, now]);

  return <span data-testid="bonus-countdown">{formatRemaining(remainingMs)}</span>;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx jest src/components/BonusCountdown.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add src/components/BonusCountdown.tsx src/components/BonusCountdown.test.tsx
git commit -m "feat: add live countdown display for bonus task deadlines"
```

---

### Task 7: `AddTaskForm` and `TaskList` wiring

**Files:**
- Create: `src/components/AddTaskForm.tsx`
- Test: `src/components/AddTaskForm.test.tsx`
- Modify: `src/components/TaskList.tsx`

**Interfaces:**
- Consumes: `CreateTaskItemInput` from `@/lib/firestore/tasks` (Task 2);
  `isBonusExpired` from `@/lib/gamification/bonusTasks` (Task 1);
  `BonusCountdown` from `./BonusCountdown` (Task 6); `CategoryId` from
  `@/lib/types`
- Produces: `<AddTaskForm onSubmit={(input: CreateTaskItemInput) => void} />`

Note: there is currently no task-creation UI anywhere in the app (`TaskList.tsx`
only lists and toggles existing tasks) — this task adds the first one.
`TaskList.tsx` has no existing test file and, per the codebase's established
pattern, isn't given one here either: it talks to Firestore directly (like
`HabitList.tsx`/`StreakCalendar.tsx`), and none of those components have
tests — coverage for the underlying logic instead lives in the
`src/lib/firestore/tasks.test.ts` suite from Task 2. `AddTaskForm` is a pure
presentational component (matches `HabitCard`'s pattern) and gets full
coverage here.

- [ ] **Step 1: Write the failing tests**

Create `src/components/AddTaskForm.test.tsx`:

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { AddTaskForm } from "./AddTaskForm";

describe("AddTaskForm", () => {
  it("submits a plain task with the entered name and category", () => {
    const onSubmit = jest.fn();
    render(<AddTaskForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Task name"), { target: { value: "Buy strings" } });
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "projects" } });
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));

    expect(onSubmit).toHaveBeenCalledWith({ categoryId: "projects", name: "Buy strings" });
  });

  it("shows an error and does not submit when bonus is checked without a category", () => {
    const onSubmit = jest.fn();
    render(<AddTaskForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Task name"), { target: { value: "Mix the track" } });
    fireEvent.click(screen.getByLabelText(/bonus task/i));
    fireEvent.change(screen.getByLabelText("Deadline"), {
      target: { value: "2026-08-01T12:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/category/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits a bonus task with difficulty and deadline when valid", () => {
    const onSubmit = jest.fn();
    render(<AddTaskForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Task name"), { target: { value: "Master the single" } });
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "projects" } });
    fireEvent.click(screen.getByLabelText(/bonus task/i));
    fireEvent.change(screen.getByLabelText("Difficulty"), { target: { value: "large" } });
    fireEvent.change(screen.getByLabelText("Deadline"), {
      target: { value: "2026-08-01T12:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "projects",
      name: "Master the single",
      bonus: true,
      difficulty: "large",
      deadline: new Date("2026-08-01T12:00").toISOString(),
    });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/AddTaskForm.test.tsx`
Expected: FAIL with "Cannot find module './AddTaskForm'"

- [ ] **Step 3: Implement `src/components/AddTaskForm.tsx`**

```tsx
"use client";

import { useState, type FormEvent } from "react";
import type { CategoryId } from "@/lib/types";
import type { CreateTaskItemInput } from "@/lib/firestore/tasks";
import type { BonusDifficulty } from "@/lib/gamification/bonusTasks";

const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: "health", name: "Health" },
  { id: "learning", name: "Learning" },
  { id: "workflow", name: "Workflow" },
  { id: "hygiene", name: "Hygiene" },
  { id: "mental_health", name: "Mental Health" },
  { id: "spirituality", name: "Spirituality" },
  { id: "relationships", name: "Relationships" },
  { id: "career_outreach", name: "Career & Outreach" },
  { id: "projects", name: "Projects" },
];

const DIFFICULTIES: BonusDifficulty[] = ["small", "medium", "large"];

interface AddTaskFormProps {
  onSubmit: (input: CreateTaskItemInput) => void;
}

export function AddTaskForm({ onSubmit }: AddTaskFormProps) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<CategoryId | "">("");
  const [bonus, setBonus] = useState(false);
  const [difficulty, setDifficulty] = useState<BonusDifficulty>("small");
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    if (bonus && !categoryId) {
      setError("Bonus tasks need a category so their points have somewhere to go.");
      return;
    }
    if (bonus && !deadline) {
      setError("Bonus tasks need a deadline.");
      return;
    }
    setError(null);

    const input: CreateTaskItemInput = bonus
      ? {
          categoryId: categoryId as CategoryId,
          name: name.trim(),
          bonus: true,
          difficulty,
          deadline: new Date(deadline).toISOString(),
        }
      : { categoryId: categoryId || null, name: name.trim() };

    onSubmit(input);

    setName("");
    setDeadline("");
    setBonus(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        aria-label="Task name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New task"
      />
      <select
        aria-label="Category"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value as CategoryId | "")}
      >
        <option value="">No category</option>
        {CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <label>
        <input type="checkbox" checked={bonus} onChange={(e) => setBonus(e.target.checked)} />
        Bonus task
      </label>
      {bonus && (
        <>
          <select
            aria-label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as BonusDifficulty)}
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            aria-label="Deadline"
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="submit">Add task</button>
    </form>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/AddTaskForm.test.tsx`
Expected: PASS (3 tests)

- [ ] **Step 5: Wire `AddTaskForm` and bonus display into `TaskList.tsx`**

Replace the full contents of `src/components/TaskList.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { createTaskItem, toggleTaskDone, type CreateTaskItemInput } from "@/lib/firestore/tasks";
import { isBonusExpired } from "@/lib/gamification/bonusTasks";
import { AddTaskForm } from "./AddTaskForm";
import { BonusCountdown } from "./BonusCountdown";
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

  async function handleCreate(input: CreateTaskItemInput) {
    await createTaskItem(input);
    await reload();
  }

  return (
    <div className="flex flex-col gap-4">
      <AddTaskForm onSubmit={handleCreate} />
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => {
          const active = Boolean(task.bonus) && !isBonusExpired(task, new Date().toISOString());
          return (
            <li key={task.id} className="flex items-center gap-2">
              <input type="checkbox" checked={task.done} onChange={() => handleToggle(task)} />
              <span className={task.done ? "line-through text-gray-400" : ""}>{task.name}</span>
              {active && task.deadline && (
                <span className="text-xs text-amber-600">
                  ⭐ {task.bonusPoints} pts · <BonusCountdown deadline={task.deadline} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
```

- [ ] **Step 6: Type-check the whole project**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 7: Commit**

```bash
git add src/components/AddTaskForm.tsx src/components/AddTaskForm.test.tsx src/components/TaskList.tsx
git commit -m "feat: add bonus task creation form and countdown display to TaskList"
```

---

## Final verification

- [ ] Run the full test suite: `npx jest`
  Expected: all suites PASS, including the seven new/modified ones above.
- [ ] Run `npx tsc --noEmit` once more from the repo root to confirm no
  cross-file type errors were introduced.

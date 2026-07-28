# Kovu Neglected-Category Badge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render the already-built "neglected category" tint subsystem as a small orbiting badge on Kovu's mascot sprite, on both Home and Dashboard.

**Architecture:** A new presentational component, `NeglectedCategoryBadge`, renders a small pixel-glyph SVG (reusing `MoodIcon`'s dot-grid technique) tinted via the existing `CATEGORY_COLORS`/`dimCategoryColor()` helpers, animated with a new CSS orbit keyframe. `MascotCompanion` gains an optional `neglectedCategory` prop and renders the badge alongside the existing sprite/bubble/banner. `Home` and `Dashboard` each compute the neglected category from their own `Habit[]` fetch (existing per-page Firestore pattern — Dashboard already fetches habits; Home gains a new small fetch) and pass the result down.

**Tech Stack:** Next.js (client components), React, TypeScript, Jest + React Testing Library, Firestore (`firebase/firestore`).

## Global Constraints

- Never use "neglected," "failing," "worst," or other shaming language in any copy/aria-label — always frame as a gentle, informational nudge (compassionate-failure rule, spec §2).
- The badge is a small, secondary glyph only — never a full-sprite color wash.
- No visible on-screen text for the badge — disclosure is `aria-label` only.
- Do not introduce a shared habit-fetching hook — each page keeps its own independent Firestore fetch, per existing codebase convention.
- Do not change `stage`/`mood` computation on Home/Dashboard — they stay hardcoded (`stage="cub" mood="content"`) exactly as today; out of scope.
- Reference spec: `docs/superpowers/specs/2026-07-28-kovu-neglected-category-badge-design.md`.

---

### Task 1: `NeglectedCategoryBadge` component

**Files:**
- Create: `src/components/mascot/NeglectedCategoryBadge.tsx`
- Create: `src/components/mascot/NeglectedCategoryBadge.test.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `CategoryId` from `@/lib/types`; `CATEGORY_SEED` from `@/lib/seed/categories` (array of `{ id: CategoryId; name: string }`); `CATEGORY_COLORS: Record<CategoryId, string>` and `dimCategoryColor(hex: string): string` from `@/lib/design/categoryColors`.
- Produces: `NeglectedCategoryBadge({ categoryId, size? }: { categoryId: CategoryId | null; size?: number })` — a React component. Renders `null` when `categoryId` is `null`. Otherwise renders an `<svg data-testid="neglected-category-badge" data-category={categoryId} aria-label="{CategoryName} could use some attention." className="neglected-category-badge">`. This is the prop/behavior later tasks (`MascotCompanion`) rely on.

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/mascot/NeglectedCategoryBadge.test.tsx
import { render, screen } from "@testing-library/react";
import { NeglectedCategoryBadge } from "./NeglectedCategoryBadge";
import { CATEGORY_COLORS, dimCategoryColor } from "@/lib/design/categoryColors";

describe("NeglectedCategoryBadge", () => {
  it("renders nothing when categoryId is null", () => {
    render(<NeglectedCategoryBadge categoryId={null} />);
    expect(screen.queryByTestId("neglected-category-badge")).not.toBeInTheDocument();
  });

  it("renders a badge with an informational aria-label naming the category", () => {
    render(<NeglectedCategoryBadge categoryId="spirituality" />);
    const badge = screen.getByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("aria-label", "Spirituality could use some attention.");
    expect(badge.textContent).toBe("");
  });

  it("tints the badge with the dimmed category color", () => {
    render(<NeglectedCategoryBadge categoryId="learning" />);
    const badge = screen.getByTestId("neglected-category-badge");
    const dot = badge.querySelector("rect");
    expect(dot).toHaveAttribute("fill", dimCategoryColor(CATEGORY_COLORS.learning));
  });

  it("exposes the category via a data attribute", () => {
    render(<NeglectedCategoryBadge categoryId="hygiene" />);
    expect(screen.getByTestId("neglected-category-badge")).toHaveAttribute("data-category", "hygiene");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/mascot/NeglectedCategoryBadge.test.tsx`
Expected: FAIL — cannot find module `./NeglectedCategoryBadge`.

- [ ] **Step 3: Write the component**

```tsx
// src/components/mascot/NeglectedCategoryBadge.tsx
import type { CategoryId } from "@/lib/types";
import { CATEGORY_SEED } from "@/lib/seed/categories";
import { CATEGORY_COLORS, dimCategoryColor } from "@/lib/design/categoryColors";

const BADGE_DOTS: { x: number; y: number }[] = [
  { x: 2, y: 0 },
  { x: 1, y: 1 },
  { x: 3, y: 1 },
  { x: 2, y: 2 },
];

interface NeglectedCategoryBadgeProps {
  categoryId: CategoryId | null;
  size?: number;
}

export function NeglectedCategoryBadge({ categoryId, size = 14 }: NeglectedCategoryBadgeProps) {
  if (categoryId === null) {
    return null;
  }

  const categoryName = CATEGORY_SEED.find((category) => category.id === categoryId)?.name ?? categoryId;
  const color = dimCategoryColor(CATEGORY_COLORS[categoryId]);

  return (
    <svg
      data-testid="neglected-category-badge"
      data-category={categoryId}
      role="img"
      aria-label={`${categoryName} could use some attention.`}
      className="neglected-category-badge"
      width={size}
      height={size}
      viewBox="0 0 5 4"
      shapeRendering="crispEdges"
    >
      {BADGE_DOTS.map((dot, i) => (
        <rect key={i} x={dot.x} y={dot.y} width={1} height={1} fill={color} />
      ))}
    </svg>
  );
}
```

- [ ] **Step 4: Add orbit animation and positioning CSS**

Append to `src/app/globals.css`, directly after the existing `.mascot-levelup-banner` rule (around line 224, right before the heatmap-override comment block):

```css
@keyframes badge-orbit {
  0% { transform: translate(0, 0); }
  25% { transform: translate(3px, -3px); }
  50% { transform: translate(0, -5px); }
  75% { transform: translate(-3px, -3px); }
  100% { transform: translate(0, 0); }
}

.neglected-category-badge {
  position: absolute;
  bottom: -4px;
  left: -8px;
  z-index: 1;
  animation: badge-orbit 4000ms ease-in-out infinite;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest src/components/mascot/NeglectedCategoryBadge.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 6: Commit**

```bash
git add src/components/mascot/NeglectedCategoryBadge.tsx src/components/mascot/NeglectedCategoryBadge.test.tsx src/app/globals.css
git commit -m "feat: add NeglectedCategoryBadge component"
```

---

### Task 2: Wire badge into `MascotCompanion`

**Files:**
- Modify: `src/components/mascot/MascotCompanion.tsx`
- Modify: `src/components/mascot/MascotCompanion.test.tsx`

**Interfaces:**
- Consumes: `NeglectedCategoryBadge({ categoryId, size? })` from Task 1 (`./NeglectedCategoryBadge`); `CategoryId` from `@/lib/types`.
- Produces: `MascotCompanion` prop `neglectedCategory?: CategoryId | null` (new, optional, additive to existing `stage`/`mood`/`size`/`justLeveledUp` props). When provided and non-null, the rendered tree contains `[data-testid="neglected-category-badge"]`. When omitted or `null`, it does not. Later tasks (Dashboard, Home pages) rely on this prop name and behavior.

- [ ] **Step 1: Write the failing tests**

Add to `src/components/mascot/MascotCompanion.test.tsx` (inside the existing `describe("MascotCompanion", ...)` block, alongside the other `it(...)` cases):

```tsx
  it("renders the neglected-category badge when a category is provided", () => {
    render(<MascotCompanion stage="cub" mood="content" neglectedCategory="spirituality" />);
    expect(screen.getByTestId("neglected-category-badge")).toHaveAttribute("data-category", "spirituality");
  });

  it("does not render the neglected-category badge when omitted", () => {
    render(<MascotCompanion stage="cub" mood="content" />);
    expect(screen.queryByTestId("neglected-category-badge")).not.toBeInTheDocument();
  });

  it("does not render the neglected-category badge when explicitly null", () => {
    render(<MascotCompanion stage="cub" mood="content" neglectedCategory={null} />);
    expect(screen.queryByTestId("neglected-category-badge")).not.toBeInTheDocument();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/mascot/MascotCompanion.test.tsx`
Expected: FAIL — `neglected-category-badge` test id not found (prop doesn't exist yet, TS may also flag the unknown prop).

- [ ] **Step 3: Add the prop and render the badge**

In `src/components/mascot/MascotCompanion.tsx`, update imports and the props interface, and render the badge inside the `.mascot-companion` wrapper:

```tsx
import type { MascotMood, MascotStage } from "@/lib/mascot/mascotState";
import type { CategoryId } from "@/lib/types";
import { MascotSprite } from "./MascotSprite";
import { MoodIcon } from "./moodIcons";
import { NeglectedCategoryBadge } from "./NeglectedCategoryBadge";
import { LEVEL_UP_SPRITE_SHEETS } from "./mascotSpriteSheets";
```

```tsx
interface MascotCompanionProps {
  stage: MascotStage;
  mood: MascotMood;
  size?: number;
  justLeveledUp?: boolean;
  neglectedCategory?: CategoryId | null;
}

export function MascotCompanion({
  stage,
  mood,
  size = 128,
  justLeveledUp = false,
  neglectedCategory = null,
}: MascotCompanionProps) {
```

Inside the returned JSX, immediately after the `<MascotSprite ... />` element (still within the `.mascot-companion` div):

```tsx
      <MascotSprite
        stage={stage}
        mood={mood}
        size={size}
        reacting={justLeveledUp}
        levelUpSheet={justLeveledUp && stage !== "cub" ? LEVEL_UP_SPRITE_SHEETS[stage] : undefined}
        onTap={handleTap}
      />
      <NeglectedCategoryBadge categoryId={neglectedCategory} />
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/mascot/MascotCompanion.test.tsx`
Expected: PASS (all tests, including the 3 new ones)

- [ ] **Step 5: Commit**

```bash
git add src/components/mascot/MascotCompanion.tsx src/components/mascot/MascotCompanion.test.tsx
git commit -m "feat: render neglected-category badge in MascotCompanion"
```

---

### Task 3: Wire into Dashboard

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/dashboard/page.test.tsx`

**Interfaces:**
- Consumes: `neglectedCategory(habits: Habit[]): CategoryId | null` from `@/lib/mascot/mascotState`; `MascotCompanion`'s `neglectedCategory` prop from Task 2.
- Produces: Dashboard's `MascotCompanion` now receives a live `neglectedCategory` prop computed from the page's existing `habitsById` state. No new exports.

- [ ] **Step 1: Write the failing test**

Replace the `firebase/firestore` mock and add a new test in `src/app/dashboard/page.test.tsx`:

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
          { data: () => ({ id: "b", categoryId: "learning", currentStreak: 0 }) },
        ],
      });
    }
    return Promise.resolve({ docs: [] });
  }),
}));

describe("DashboardPage", () => {
  it("renders a mini mascot status indicator in a header strip above the heatmap", async () => {
    render(<DashboardPage />);
    const sprite = await screen.findByTestId("mascot-sprite");
    const heading = screen.getByText("Consistency");
    expect(sprite.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("passes the neglected category to the mascot as a badge", async () => {
    render(<DashboardPage />);
    const badge = await screen.findByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("data-category", "learning");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/app/dashboard/page.test.tsx`
Expected: FAIL — `findByTestId("neglected-category-badge")` times out (badge not rendered yet).

- [ ] **Step 3: Compute and pass the neglected category**

In `src/app/dashboard/page.tsx`, add the import and compute `neglected` alongside the existing `trendData` derivation, then pass it to `MascotCompanion`:

```tsx
import { computeMilestoneProgress } from "@/lib/gamification/milestones";
import { neglectedCategory } from "@/lib/mascot/mascotState";
import type { Habit, HabitCheckIn, Milestone } from "@/lib/types";
```

```tsx
  const trendData: DailyPoints[] = Object.entries(pointsByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, points]) => ({ date, points }));

  const neglected = neglectedCategory(Object.values(habitsById));

  return (
    <main className="max-w-2xl mx-auto p-6 flex flex-col gap-8">
      <section className="flex items-center gap-3">
        <MascotCompanion stage="cub" mood="content" size={48} neglectedCategory={neglected} />
        <span className="text-sm text-gray-500">Kovu is watching your progress</span>
      </section>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/app/dashboard/page.test.tsx`
Expected: PASS (both tests)

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/page.tsx src/app/dashboard/page.test.tsx
git commit -m "feat: wire neglected-category badge into Dashboard mascot"
```

---

### Task 4: Wire into Home

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/page.test.tsx`

**Interfaces:**
- Consumes: `neglectedCategory(habits: Habit[]): CategoryId | null` from `@/lib/mascot/mascotState`; `ensureAnonymousAuth()` from `@/lib/firebase/ensureAnonymousAuth`; `getFirestoreClient()` from `@/lib/firebase/client`; `collection`/`getDocs` from `firebase/firestore`; `Habit` from `@/lib/types`. Fetch pattern mirrors `src/components/HabitList.tsx`'s existing `reload()`.
- Produces: Home's `MascotCompanion` now receives a live `neglectedCategory` prop computed from a new `habits` state fetched on mount. No new exports.

- [ ] **Step 1: Write the failing test**

Replace `src/app/page.test.tsx` with:

```tsx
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
jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({
    docs: [
      { data: () => ({ id: "a", categoryId: "health", currentStreak: 10 }) },
      { data: () => ({ id: "b", categoryId: "learning", currentStreak: 0 }) },
    ],
  }),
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

  it("shows the neglected-category badge on the hero mascot once habits load", async () => {
    render(<Home />);
    const badge = await screen.findByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("data-category", "learning");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/app/page.test.tsx`
Expected: FAIL — `findByTestId("neglected-category-badge")` times out.

- [ ] **Step 3: Fetch habits and pass the neglected category**

Replace `src/app/page.tsx` with:

```tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { StreakCalendar } from "@/components/StreakCalendar";
import { HabitList } from "@/components/HabitList";
import { TaskList } from "@/components/TaskList";
import { neglectedCategory } from "@/lib/mascot/mascotState";
import type { Habit } from "@/lib/types";

export default function Home() {
  const [habits, setHabits] = useState<Habit[]>([]);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const habitsSnap = await getDocs(collection(db, "habits"));
      setHabits(habitsSnap.docs.map((d) => d.data() as Habit));
    })();
  }, []);

  return (
    <main className="max-w-2xl mx-auto p-6 flex flex-col gap-8">
      <section className="flex flex-col items-center">
        <MascotCompanion stage="cub" mood="content" size={192} neglectedCategory={neglectedCategory(habits)} />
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

Run: `npx jest src/app/page.test.tsx`
Expected: PASS (both tests)

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/app/page.test.tsx
git commit -m "feat: wire neglected-category badge into Home mascot"
```

---

### Task 5: Full verification pass

**Files:** None (verification only).

**Interfaces:** None — this task runs the full suite and lint across everything touched in Tasks 1-4.

- [ ] **Step 1: Run the full test suite**

Run: `npx jest`
Expected: PASS — all suites green, including `NeglectedCategoryBadge.test.tsx`, `MascotCompanion.test.tsx`, `dashboard/page.test.tsx`, `page.test.tsx`, and every pre-existing suite (no regressions).

- [ ] **Step 2: Run lint**

Run: `npm run lint`
Expected: No errors.

- [ ] **Step 3: Manual check in the running app**

Run: `npm run dev`, open `http://localhost:3000` and `http://localhost:3000/dashboard` in a browser. Confirm a small pixel dot-glyph gently drifts near a bottom-left corner of both the large Home hero mascot and the small Dashboard corner mascot (assuming seeded habit data has an unambiguous lowest-streak category), and that it never appears as a wash over the sprite.

- [ ] **Step 4: Commit (if Step 3 uncovered fixes)**

Only if manual verification required code changes:

```bash
git add -A
git commit -m "fix: address manual verification findings for neglected-category badge"
```

If no fixes were needed, skip this step — Task 4's commit is already the final state.

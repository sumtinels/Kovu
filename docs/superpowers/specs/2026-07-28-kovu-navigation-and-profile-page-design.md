# Kovu Navigation & Profile Page — Design Spec

**Date:** 2026-07-28
**Project:** `ALANS CLASS/KOVU` (Next.js habit-gamification PWA)
**Status:** Approved, ready for planning

## Context

Kovu currently has two real pages (`src/app/page.tsx` / Home, `src/app/dashboard/page.tsx` / Dashboard) plus a pre-auth `/login` screen, with no navigation between them — a holdover from the original build plan and the subsequent visual redesign, both of which deliberately kept the surface area to two screens (see `docs/superpowers/specs/2026-07-24-kovu-ui-redesign-design.md`, "Out of Scope": *"Any new top-level page/screen"*).

That consolidation is being revisited. Home has become overloaded (mascot, routine habits, bonus tasks, and a full-year consistency heatmap all on one screen), and there's no dedicated place to browse historical stats. This spec adds real navigation and splits content across five screens.

This spec covers **navigation and page structure only**. It explicitly does not redesign the Consistency tracker's internals (that heatmap-to-Day/Week/Month/Year-tabs redesign is a separate, already-partially-scoped follow-up spec) or design `/settings`' actual content (stubbed here, designed later).

## 1. Routes

| Route | Status | Purpose |
|---|---|---|
| `/` (Home) | existing, trimmed | Mascot hero + today's routine habit checklist. The fast daily-open screen. |
| `/tasks` | **new** | Bonus-task list + `AddTaskForm`, moved from Home as-is. |
| `/dashboard` | existing, trimmed | Mini mascot header strip, Milestones, Points-over-time. |
| `/profile` | **new** | Consistency section, moved from Dashboard as-is (its internal redesign is a separate spec). |
| `/settings` | **new** | Stub placeholder ("Coming soon"). Real content is a future spec. |
| `/login` | existing, unchanged | Pre-auth screen. Not part of the tab bar. |

## 2. Content Moves

- **Home** loses: `TaskList`/`AddTaskForm` (bonus tasks), `StreakCalendar` (heatmap).
- **Tasks** (new) gains exactly what Home lost, unmodified.
- **Dashboard** loses: the Consistency `HeatmapGrid` section (heading, caption, legend, and all).
- **Profile** (new) gains exactly what Dashboard lost, unmodified — this page becomes the target of the separate Day/Week/Month/Year tracker redesign later.
- **Settings** (new): a single stub page, no real functionality yet.

No data-fetching logic changes — each page keeps fetching what it needs via the existing `getFirestoreClient()` + `getDocs` pattern; only which component renders on which route changes.

## 3. Bottom Tab Bar

A new `BottomNav` client component, rendered once from `RootLayout` (`src/app/layout.tsx`) so every route gets it without per-page duplication. Uses real Next.js routes (`next/link` + `usePathname()`), not client-only tab-switching — this preserves back/forward navigation, deep-linking, and PWA "reopen where I left off" behavior that already works today.

**Hides itself on `/login`** (checked via `usePathname()`), since that's a pre-auth screen, not a nav destination.

**Five tabs**, each a glyph + label:

| Route | Glyph | Label |
|---|---|---|
| `/` | 🐾 | Home |
| `/tasks` | ✓ | Tasks |
| `/dashboard` | 🚩 | Dashboard |
| `/profile` | 👤 | Profile |
| `/settings` | ⚙ | Settings |

Icons are simple Unicode glyphs styled with the pixel font for now, not commissioned sprite-sheet art — avoids a bigger asset-pipeline task; the component's shape (glyph + label per tab) doesn't need to change if custom sprites replace the glyphs later.

**Visual treatment:** fixed to the viewport bottom (`position: fixed; bottom: 0; width: 100%`), `--kovu-dusk` background, `--kovu-navy` top border (hard 1-2px edge, no blur — consistent with the rest of the redesign's flat pixel-border language). Active tab is picked out with `--kovu-gold` text/glyph color plus a pixel-style underline (not a background pill, to stay flat/hard-edged). Safe-area-aware bottom padding (`env(safe-area-inset-bottom)`) for iOS home-indicator clearance, since this is an installable PWA.

**Layout impact:** every page's `<main>` needs bottom padding added so its last section doesn't render underneath the fixed nav.

## 4. Testing

- `BottomNav.test.tsx`: renders all 5 links with correct `href`s; given a pathname, the matching tab gets `aria-current="page"` and the active styling class. Pure prop/pathname-driven — no router mocking needed beyond whatever `usePathname` stub the existing test setup already uses elsewhere.
- `HomePage.test.tsx` / `DashboardPage.test.tsx`: update assertions — remove checks for bonus-task and heatmap content now that they've moved.
- `TasksPage.test.tsx` (new) / `ProfilePage.test.tsx` (new): the moved assertions land here instead.
- `SettingsPage.test.tsx` (new): smoke test — renders without crashing.
- Accessibility: `<nav aria-label="Primary">` landmark; active link gets `aria-current="page"`.

## Out of Scope

- Redesigning the Consistency tracker's internals (Day/Week/Month/Year tabs, weekly-total line graph, bar charts, click-to-drill-down) — separate follow-up spec.
- A dedicated full calendar/history-browsing screen ("period-tracker style") — separate future spec.
- Real `/settings` content (notification prefs, passcode change, etc.) — separate future spec.
- Custom sprite-sheet icons for the tab bar (Unicode glyphs are the shipped v1).

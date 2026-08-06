# Quest Habit Content — Design

## Problem

The quest architecture ([2026-08-06-quest-architecture-design.md](./2026-08-06-quest-architecture-design.md)) shipped with all 7 quest cards empty — no habit had a `questId` set. Separately, discovery during this design found that the "placeholder habits" mentioned in that spec were never actually seeded: production Firestore already holds 11 real habits (created 2026-07-24, with real streak history) predating the quest feature entirely. This design assigns those 11 into quests and adds the real daily-checklist content the user actually wants tracked, without disturbing existing streak data.

## Source material

Two inputs shaped the final content:

1. The user's quest-by-quest checklist outline (Morning Ritual sub-groups, Train Body, Learn, Deep Work, Grow Your Brand, Advance Your Career, Reflect & Reset).
2. A raw personal ritual-notes dump (timed morning/night routines, grooming/tidy schedules, career/portfolio checklist). Only the Mon–Sat daily items from these notes were incorporated; day-specific (Saturday haircut, Monday nails, Sunday/Wednesday chores) and weekly items (Sunday Reset, finance/weekly review) were excluded — Kovu's `Habit` model has no recurrence field, only daily check-in, so weekly/day-specific content doesn't fit without a new mechanism. That's out of scope here, same as Sunday Reset/Meal Prep was excluded from the original quest-architecture spec.

## Decisions

- **Granularity**: one habit row per checklist item, not bundled — matches how `HabitCard`/`QuestCard` already render (one row = one check-in) and gives real per-item streaks.
- **Train Body vs. Morning Ritual**: Train Body owns exercise (`Move your body 20 min`, plus two new pushup habits). Morning Ritual's "body" bucket became `Groom` instead of a workout duplicate.
- **Deep Work's "finances"**: not modeled as a habit (finances isn't a daily-checkable task and Kovu has no recurring-task mechanism). Left to the existing one-off Tasks feature — the user creates a Task manually when they actually do a finance session. No new mechanism built.
- **Advance Your Career**: combined into a single habit (`Career push`) rather than 3 separate habits (audition/rehearse/job search), since those don't happen daily and 3 separate habits would leave the ring perpetually low. Real note items `Duolingo` and `Audition Queue` were considered but explicitly excluded from this pass per the user.
- **Morning Ritual bucket content**: the 3 buckets that already mapped to real pre-existing habits (Spiritual→Meditate, Voice→Vocal warmups, Hygiene→Skincare routine) were left unchanged — they weren't guesses needing correction. The 6 buckets that were originally invented placeholders (Hydrate, Environment, Mind, Body, Recovery, Presence) were rewritten using real vocabulary from the notes (Tidy, Motivational/audiobook, Groom, Oil, Music); Hydrate had no direct note equivalent and was kept as-is.
- **Reflect & Reset**: expanded beyond the original single "evening journal" concept to include a distinct **morning** journal (a separate real practice per the notes, ~10:30am) plus 4 of the Night Ritual's core items (teeth, shower, tidy, dishes). The rest of Night Ritual (hair wrap, smoothie prep, laundry) stayed out.
- **XP**: categories carry different point values, roughly matching the existing 3–10 range already in Firestore (quick items ~3–5, effortful ~8–10). Exact numbers were explicitly de-prioritized by the user ("idc how many").

## Final content

**Reused habits** (existing Firestore doc, `questId` added, some renamed — streak/point history untouched):

| doc id | name | quest | change |
|---|---|---|---|
| `aq9ocjk6qC0ZLcePi7Y2` | Meditate | morning_ritual | + questId |
| `QGwwwAXJXrU9FqkWdGa7` | Vocal warmups | morning_ritual | + questId |
| `Kd6v5XUZjoctNzPPTASP` | Skincare routine | morning_ritual | + questId |
| `MIxcizAbxubShFTuwva4` | Move your body 20 min | train_body | + questId |
| `ukg2fizGcuV0ejTR0oPe` | 5 min breathing/journaling → **Breathing practice** | learn | + questId, renamed |
| `wkeaC53npCvhfAeiOXu5` | Read 10 pages → **Read 20 min** | learn | + questId, renamed |
| `WX0f4r2Ylms0td7alZWY` | 30 min on Kovu / current project → **Primary project focus block** | deep_work | + questId, renamed |
| `iqc25fEvtqZhL1afBtnu` | One outreach message → **Outreach message** | grow_brand | + questId, renamed |
| `dtPB7O5KJAGGx0pZRM2w` | Plan tomorrow before bed → **Evening journal** | reflect_reset | + questId, renamed |

**Left unassigned** (`questId` stays `null`, no other change): `Cdn2n0jnAFGb57L1rSQl` (No late-night sugar), `uMkW1wRS81uQHrywRtEt` (Reach out to someone you love).

**New habits** (`kind: positive`, `reminderTime: null`, `currentStreak: 0`, `longestStreak: 0`):

| name | icon | quest | category | XP |
|---|---|---|---|---|
| Hydrate | 💧 | morning_ritual | health | 5 |
| Tidy | 🧹 | morning_ritual | workflow | 5 |
| Motivational / audiobook | 🎧 | morning_ritual | mental_health | 5 |
| Groom | 🪒 | morning_ritual | health | 5 |
| Oil (post-gym) | 🧴 | morning_ritual | health | 5 |
| Music | 🎵 | morning_ritual | mental_health | 5 |
| Do pushups | 💪 | train_body | health | 5 |
| Do 5 more pushups | 💪 | train_body | health | 5 |
| Website work | 🌐 | grow_brand | career_outreach | 8 |
| Social post | 📱 | grow_brand | career_outreach | 5 |
| Write 20 ideas | 💡 | grow_brand | career_outreach | 8 |
| Career push (audition/rehearse/job search) | 🎭 | advance_career | career_outreach | 10 |
| Morning journal | 📓 | reflect_reset | mental_health | 5 |
| Brush teeth (floss + brush) | 🪥 | reflect_reset | hygiene | 3 |
| Evening shower | 🚿 | reflect_reset | hygiene | 3 |
| Evening tidy | 🧹 | reflect_reset | workflow | 3 |
| Dishes | 🍽️ | reflect_reset | workflow | 3 |

Result: 9 reused + 2 unassigned + 17 new = 28 total habits. Quest habit counts: Morning Ritual 9, Train Body 3, Learn 2, Deep Work 1, Grow Your Brand 4, Advance Your Career 1, Reflect & Reset 6.

## Migration mechanism

No admin tooling exists for writing habits today (they're created client-side via `AddHabitForm`). A one-off Node script (`scripts/_migrate-quest-habits.mjs`, deleted after running) uses `firebase-admin` with the project's existing `ADMIN_SDK_*` env credentials (see `src/lib/firebase/admin.ts`) to:

1. `update()` the 9 existing docs listed above (add `questId`, rename where noted) — no other fields touched.
2. `create()` the 17 new docs with generated ids, matching the shape `createHabit()` produces.

Run once against production, then deleted from the repo — this is a data migration, not application code, and not meant to be re-run.

## Also in scope (unrelated code-quality items, bundled into this slice)

1. **`useTodayHabits()` hook** — [HabitList.tsx](../../../src/components/HabitList.tsx) and [dashboard/page.tsx](../../../src/app/dashboard/page.tsx) duplicate the same `reload`/`handleCheckIn`/`handleCheckOut`/`ensureAnonymousAuth` block verbatim. Extract to `src/hooks/useTodayHabits.ts`; both components consume it. No behavior change.
2. **`BottomNav.test.tsx`** — asserts only 6 of 7 tab hrefs (Kovu's link is untested). Add the missing assertion.
3. **`dashboard/page.test.tsx` "today" scoping** — the `where` mock is a no-op stub that ignores its arguments, so a checkIn from a different date would still appear and the test wouldn't catch it. Make the mock filter by the date actually passed to `where(...)`, and add a fixture checkIn dated outside "today" to prove exclusion.

## Explicitly out of scope

- Sunday Reset, weekly review, finance review, Sunday Meal Prep (no recurrence concept exists).
- Day-specific grooming/tidy items (haircut, nails, eyebrows, laundry, sinks — all tied to specific weekdays).
- Career/portfolio checklist (apps to apply to, portfolio assets) — belongs to a future "career pipeline" feature, not the daily habit grid.
- Duolingo and Audition Queue as habits (real note items, explicitly deferred).
- Per-quest completion bonus XP, "choose one of N" semantics, retiring/renaming the 9 categories — already excluded by the parent quest-architecture spec and unaffected here.

## Testing

- Habit content migration is a data write, not unit-testable; verified by re-running a read-only inventory script post-migration and by checking `/dashboard` live.
- `useTodayHabits.test.ts` covers the extracted hook; `HabitList`/`dashboard` existing tests continue to pass unchanged (refactor, not behavior change).
- `BottomNav.test.tsx` and `dashboard/page.test.tsx` updated per items 2–3 above.

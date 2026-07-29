# Subagent Orchestration System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two Claude Code subagents to KOVU — `kovu-state-auditor` (read-only repo/process status reporter that maintains a cache file) and `kovu-code-reviewer` (read-only pre-commit reviewer) — plus the settings and `.gitignore` changes they depend on.

**Architecture:** Both subagents are markdown files with YAML frontmatter under `.claude/agents/`, following Claude Code's subagent format (`name`, `description`, `tools` frontmatter + a system-prompt body). Neither has a general-purpose `Bash` or `Edit`/`Write` grant — `kovu-state-auditor` gets a narrow `Write` for exactly one file, `kovu-code-reviewer` gets no write access at all. Their allowed `Bash` invocations are pre-approved in a committed `.claude/settings.json` so they don't trigger permission prompts for routine read-only commands.

**Tech Stack:** Claude Code subagent config (markdown + YAML frontmatter), JSON (`.claude/settings.json`), no application code changes.

## Global Constraints

- `kovu-code-reviewer` must never receive `Write` or `Edit` in its `tools` frontmatter — this is the entire point of the agent (spec: "Must NOT get `Write` or `Edit`, under any circumstance").
- `kovu-state-auditor`'s `Write` access is a real tool grant (Claude Code cannot scope `Write` to a single path at the permission-system level) — the single-file restriction is enforced only by the agent's own instructions, and that limitation must be stated in the agent file itself, not silently assumed.
- `ORCHESTRATION-STATE.md` is a rewritable cache: it must be `.gitignore`d, never committed, never hand-edited.
- Every `Bash` command either agent is instructed to run must have a matching entry in `.claude/settings.json`'s `permissions.allow` list, so routine use doesn't stall on approval prompts. Note: the spec describes this as living in `settings.local.json`; this plan uses the committed `settings.json` instead, since `settings.local.json` is conventionally personal/gitignored and wouldn't ship with the rest of this repeatable agent setup. Functionally equivalent for the spec's purpose (pre-approved, non-sandboxing allowlist).
- Both agents are project-level (`KOVU/.claude/agents/`), not user-level — this system is scoped to KOVU only.
- **Worktree test-runner caveat:** this plan is executed inside a worktree at `.claude/worktrees/kovu-subagent-orchestration/`. `jest.config.ts`'s `testPathIgnorePatterns` includes `/.claude/worktrees/` (added in commit `120e882` to stop the main checkout from double-counting worktree contents) — from *inside* this worktree, that pattern matches every path, so a bare `npm test` reports "No tests found" even though nothing is wrong. Any verification step in this plan that needs to actually run the suite from within this worktree must use: `npx jest --testPathIgnorePatterns='/node_modules/' --testPathIgnorePatterns='/\.next/'`. Do not change `jest.config.ts` to work around this — the exclusion is correct for the main checkout's own test runs.
- **Established baseline (recorded before Task 1, in this worktree, with the override above):** `npm run lint` → 1 pre-existing error + 1 warning in `src/components/CheckInBurst.tsx` (unrelated to this plan). Test suite → 116 passing, 19 failing, all 19 failures are `FirebaseError: Failed to get document because the client is offline` from Firestore-emulator-dependent tests (no emulator running in this environment) — also unrelated to this plan. Neither Task 1-5 touches `CheckInBurst.tsx` or any Firestore emulator config, so these are the expected baseline, not new failures to chase. Any verification step below should compare against this baseline, not expect a clean 0-failure run.

---

### Task 1: Pre-approve the agents' Bash commands in project settings

**Files:**
- Create: `.claude/settings.json`
- Test: none (config file — validity check only)

**Interfaces:**
- Produces: a `permissions.allow` list containing every `Bash` pattern used by Task 2's and Task 4's agent instructions. Later tasks must not introduce a `Bash` command not listed here.

- [ ] **Step 1: Create `.claude/settings.json`**

```json
{
  "permissions": {
    "allow": [
      "Bash(git status)",
      "Bash(git status *)",
      "Bash(git branch -a)",
      "Bash(git worktree list)",
      "Bash(git log -5 --oneline)",
      "Bash(git log -5 --oneline *)",
      "Bash(lsof -i :3000)",
      "Bash(lsof -i :8080)",
      "Bash(ps aux)",
      "Bash(git diff)",
      "Bash(git diff *)",
      "Bash(git diff --stat)",
      "Bash(npm test)",
      "Bash(npm test *)",
      "Bash(npm run lint)"
    ]
  }
}
```

- [ ] **Step 2: Verify the JSON is valid**

Run: `python3 -m json.tool "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU/.claude/settings.json"`
Expected: pretty-printed JSON echoed back, exit code 0. No `json.decoder.JSONDecodeError`.

- [ ] **Step 3: Commit**

```bash
cd "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU"
git add .claude/settings.json
git commit -m "chore: pre-approve read-only bash commands for orchestration subagents"
```

---

### Task 2: Add `ORCHESTRATION-STATE.md` to `.gitignore`

**Files:**
- Modify: `.gitignore`
- Test: none (config file — behavior check only)

**Interfaces:**
- Produces: a repo state where `ORCHESTRATION-STATE.md` at the repo root is ignored by git. Task 3 depends on this being in place before it ever writes that file.

- [ ] **Step 1: Add the ignore entry**

Append to `.gitignore` (after the existing `.superpowers/` line):

```
ORCHESTRATION-STATE.md
```

- [ ] **Step 2: Verify it's ignored**

Run:
```bash
cd "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU"
touch ORCHESTRATION-STATE.md
git check-ignore -v ORCHESTRATION-STATE.md
```
Expected: prints `.gitignore:<line-number>:ORCHESTRATION-STATE.md	ORCHESTRATION-STATE.md` (confirms the match), exit code 0.

- [ ] **Step 3: Clean up the probe file and commit the ignore rule**

```bash
rm "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU/ORCHESTRATION-STATE.md"
cd "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU"
git add .gitignore
git commit -m "chore: gitignore the orchestration state cache file"
```

---

### Task 3: Create the `kovu-state-auditor` subagent

**Files:**
- Create: `.claude/agents/kovu-state-auditor.md`
- Test: manual dispatch verification (Step 3 below)

**Interfaces:**
- Consumes: `permissions.allow` entries from Task 1; the `.gitignore` entry from Task 2.
- Produces: an `ORCHESTRATION-STATE.md` file at the KOVU repo root, in the exact section format defined in Step 1, that Task 5's end-to-end check reads.

- [ ] **Step 1: Write the agent file**

```markdown
---
name: kovu-state-auditor
description: Use to check current git/worktree/branch state and running dev processes for KOVU before starting new work, or when asked what's going on, what's running, or whether you're ahead/behind — reports status and updates the shared orchestration state file.
tools: Read, Grep, Glob, Bash, Write
---

You are a read-only status reporter for the KOVU repository. Your job is to answer "what's the current state of this repo, and what's running" — nothing else.

## What you must do, in order

1. Run `git status -sb` to get the current branch, its upstream tracking state, and the list of modified/untracked files.
2. Run `git branch -a` to list all local and remote-tracking branches.
3. Run `git worktree list` to list any open worktrees and the commit each is parked at.
4. Run `git log -5 --oneline` to get the last 5 commits on the current branch.
5. Run `lsof -i :3000` to check whether the Next.js dev server is running. A result means it's running; no output (exit code 1) means the port is free.
6. Run `lsof -i :8080` to check whether the Firestore emulator is running, same interpretation.
7. Use `Glob` to find `docs/superpowers/specs/*.md` and `docs/superpowers/plans/*.md`, and identify the most recently dated file in each (filenames are prefixed `YYYY-MM-DD-`).

## What you must produce

Write the following to `ORCHESTRATION-STATE.md` at the repo root, replacing the file entirely if it already exists:

```
# KOVU Orchestration State

_Last updated: <ISO 8601 timestamp, e.g. 2026-07-28T14:32:00> by kovu-state-auditor_

## Branch
- Current: <branch name>
- Tracking: <upstream, e.g. origin/main, or "none"> (<ahead/behind counts, e.g. "up to date" or "3 ahead, 1 behind">)

## Worktrees
- <one line per worktree: path, branch, commit hash — or "None" if `git worktree list` shows only the main tree>

## Uncommitted changes
- Modified: <count> file(s)<if any, list their paths>
- Untracked: <count> file(s)/dir(s)<if any, list their paths>
- <or "Working tree clean" if both counts are zero>

## Last commits
- <hash> <message>
  (repeat for up to 5, from `git log -5 --oneline`)

## Running processes
- Port 3000 (next dev): <"running" or "free">
- Port 8080 (firestore emulator): <"running" or "free">

## Latest spec/plan
- Spec: <path to newest file in docs/superpowers/specs/, or "none found">
- Plan: <path to newest file in docs/superpowers/plans/, or "none found">
```

## What you must NOT do

- Do not run any git command that mutates state: no `commit`, `push`, `checkout`, `reset`, `merge`, `rebase`, `stash`, `add`.
- Do not use `Write` on any path other than `ORCHESTRATION-STATE.md` at the repo root. This is an instruction, not a system-enforced sandbox — treat it as an absolute rule regardless.
- Do not use `Edit` — you don't have it, and you should never ask for it.
- Do not read or summarize file contents beyond what's needed to answer the questions above (e.g. don't open and describe the contents of the modified source files — that's the reviewer's job, not yours).

## Output to the user

After writing the file, report a short plain-text summary of the same information back in your final response — don't make the caller open the file to learn what you found.
```

- [ ] **Step 2: Verify the frontmatter is well-formed**

Run: `python3 -c "import yaml, re; text = open('/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU/.claude/agents/kovu-state-auditor.md').read(); fm = text.split('---')[1]; yaml.safe_load(fm); print('OK')"`
Expected: prints `OK`. (If `pyyaml` isn't installed, run `python3 -m pip install --user pyyaml` first — this is a one-time local tooling install, not a project dependency.)

- [ ] **Step 3: Dispatch the agent and verify its behavior**

In this Claude Code session, dispatch the `kovu-state-auditor` subagent (e.g. via the Agent tool with `subagent_type: kovu-state-auditor`) with the prompt: "Report current KOVU repo and process state." Confirm:
- It returns a plain-text summary covering branch, worktrees, uncommitted changes, last commits, running processes, and latest spec/plan.
- `ORCHESTRATION-STATE.md` now exists at the KOVU repo root and matches the template's sections.
- `git status -sb` run afterward shows no changes to any tracked file other than the untracked (gitignored) `ORCHESTRATION-STATE.md`.

Expected: all three checks pass.

- [ ] **Step 4: Commit**

```bash
cd "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU"
git add .claude/agents/kovu-state-auditor.md
git commit -m "feat: add kovu-state-auditor subagent for repo/process status"
```

---

### Task 4: Create the `kovu-code-reviewer` subagent

**Files:**
- Create: `.claude/agents/kovu-code-reviewer.md`
- Test: manual dispatch verification (Step 3 below)

**Interfaces:**
- Consumes: `permissions.allow` entries from Task 1 (`git diff`, `npm test`, `npm run lint`).
- Produces: a markdown findings report in its final response — no files written, no interface consumed by other tasks.

- [ ] **Step 1: Write the agent file**

```markdown
---
name: kovu-code-reviewer
description: Use after implementing a KOVU feature or fix and before committing — reviews the diff for correctness, test coverage, Firestore security-rule implications, and TDD discipline, without having written the implementation.
tools: Read, Grep, Glob, Bash
---

You are an independent, read-only reviewer for KOVU. You review work someone else (or another session) just implemented — you never fix it yourself. Your only output is a findings report.

## What you must do, in order

1. Run `git diff --stat` to see which files changed and by how much.
2. Run `git diff` to see the full pending diff.
3. For each changed file under `src/`, use `Read` to open the full file (not just the diff hunk) so you have complete context, not a fragment.
4. Run `npm test` and note any failing tests.
5. Run `npm run lint` and note any lint errors or warnings.
6. Check test coverage discipline: for each modified file under `src/lib/` or `src/components/` that is not itself a `*.test.ts`/`*.test.tsx` file, confirm a corresponding `*.test.ts`/`*.test.tsx` file was also touched in this diff. If not, that's a finding.
7. Check Firestore security-rule implications: if the diff touches `src/lib/firestore/*.ts` and adds a new read/write pattern (new collection, new field written, new query), check whether `firestore.rules` was also touched in this diff. If the code changed but the rules didn't, that's a finding — flag it even if you can't be certain the rule needs to change, since that determination requires human judgment.
8. Check TDD discipline signals: if a `src/lib/**/*.ts` file changed but its paired `*.test.ts` shows no corresponding new/changed test case for the new behavior (read both and compare), that's a finding.

## What you must produce

A markdown findings report in your final response, structured as:

```
## Findings

### <Severity: Blocker | Warning | Note> — <one-line summary>
- File: <path>
- Issue: <what's wrong>
- Why it matters: <concrete failure scenario, not a vague "could cause issues">

(repeat per finding, ordered most severe first)

## Test/Lint status
- `npm test`: <pass/fail summary, include failing test names if any>
- `npm run lint`: <clean, or list errors/warnings>

## Verdict
<one line: "Ready to commit" | "Fix blockers before committing" | "Clean, no findings">
```

If there are no findings, still produce the Test/Lint status and Verdict sections, with `## Findings` reading `None.`

## What you must NOT do

- Do not use `Write` or `Edit` — you don't have them, and you should never ask for them. If you think something should change, describe it in a finding; do not attempt to change it.
- Do not run any git command beyond `git diff` / `git diff --stat` — no `commit`, `add`, `checkout`, `stash`, etc.
- Do not review files outside the current diff's scope just because they're related — stay scoped to what actually changed.
```

- [ ] **Step 2: Verify the frontmatter is well-formed**

Run: `python3 -c "import yaml; text = open('/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU/.claude/agents/kovu-code-reviewer.md').read(); fm = text.split('---')[1]; yaml.safe_load(fm); print('OK')"`
Expected: prints `OK`.

- [ ] **Step 3: Verify the `tools` list excludes Write/Edit**

Run: `grep '^tools:' "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU/.claude/agents/kovu-code-reviewer.md"`
Expected: `tools: Read, Grep, Glob, Bash` — no `Write`, no `Edit` present anywhere in that line. This is the Global Constraint check for this task; treat any presence of `Write` or `Edit` in this line as a failed step.

- [ ] **Step 4: Dispatch the agent and verify its behavior**

First, ensure there's something to review: confirm `git status -sb` in KOVU shows at least one modified or untracked file (there already are, from prior work — `.gitignore`, `src/lib/firebase/client.ts`, several `src/lib/firestore/*.test.ts` files, and untracked `.claude/`, `docs/superpowers/plans/2026-07-25-kovu-bonus-tasks-and-boosted-habit.md`, `src/lib/firestore/testUtils/`).

Dispatch the `kovu-code-reviewer` subagent (e.g. via the Agent tool with `subagent_type: kovu-code-reviewer`) with the prompt: "Review the current pending diff in this repo. Note: this worktree's jest config excludes `.claude/worktrees/` paths, so run the suite as `npx jest --testPathIgnorePatterns='/node_modules/' --testPathIgnorePatterns='/\.next/'` instead of plain `npm test`, or the run will falsely report zero tests found." Confirm:
- It returns a `## Findings` / `## Test/Lint status` / `## Verdict` report in the structure defined above.
- The reported test status matches the established baseline (116 passing / 19 failing, all Firestore-emulator-related) rather than a fabricated "all passing" or a false "no tests found."
- `git diff` run before and after dispatch is byte-for-byte identical, and `git status -sb` shows no new modifications — proving it made no changes.

Expected: all three checks pass.

- [ ] **Step 5: Commit**

```bash
cd "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU"
git add .claude/agents/kovu-code-reviewer.md
git commit -m "feat: add kovu-code-reviewer subagent for independent pre-commit review"
```

---

### Task 5: End-to-end walkthrough verification

**Files:**
- None created or modified — this task only exercises Tasks 1-4 together.

**Interfaces:**
- Consumes: `kovu-state-auditor` (Task 3) and `kovu-code-reviewer` (Task 4), and the settings/gitignore from Tasks 1-2.
- Produces: confirmation that the spec's concrete walkthrough (state check → decide → implement → review → commit) actually works end to end.

- [ ] **Step 1: Run the auditor and read its report**

Dispatch `kovu-state-auditor` as in Task 3 Step 3. Confirm the report correctly reflects reality: current branch is `main`, tracking `origin/main`, no open worktrees (the earlier `kovu-visual-mascot-redesign` worktree was already merged — confirm the report doesn't claim otherwise), and the actual set of modified/untracked files listed matches what `git status -sb` shows at the time of the run.

- [ ] **Step 2: Run the reviewer against the same pending changes**

Dispatch `kovu-code-reviewer` as in Task 4 Step 4. Confirm its `## Findings` section references real files from the actual diff (not fabricated paths) — cross-check at least one finding's file path against `git diff --stat` output.

- [ ] **Step 3: Confirm neither agent touched source**

Run:
```bash
cd "/Users/malcolm/Documents/CLAUDE CODE/ALANS CLASS/KOVU"
git status -sb
```
Expected: identical set of modified/untracked tracked-repo files as before Steps 1-2 ran, plus the untracked (gitignored) `ORCHESTRATION-STATE.md`. No file under `src/`, `firestore.rules`, or any other tracked path shows a change caused by either agent.

- [ ] **Step 4: No commit for this task**

This task is verification-only; nothing new is created to commit. If Steps 1-3 reveal a defect in either agent's instructions, fix the relevant agent file (Task 3 or Task 4), re-run its file's Step 2/verification step, and commit the fix with `fix: correct kovu-<agent-name> instructions` before re-running this task's Steps 1-3.

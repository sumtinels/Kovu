# Subagent Orchestration System — Design Spec

Date: 2026-07-28
Status: Approved by user, pending implementation plan
Scope: KOVU only

## Problem

The recurring pain in single-agent Claude Code sessions on KOVU is not task complexity, it's **lost situational awareness**:

- Git worktrees or branches can sit unmerged and forgotten (KOVU has used a worktree-per-feature pattern before — `kovu-visual-mascot-redesign` was one, since merged — and nothing currently surfaces whether a worktree like that is still open or already landed).
- Background dev processes (`next dev` on :3000, `firebase emulators`, etc.) can get left running across sessions without anyone tracking it.
- No single point tells Mal, at a glance, "is the repo state clean, and is my work moving forward or has it drifted."

A second, related pain: the same session that writes a feature also reviews it, so review doesn't catch what implementation missed.

Both are addressed with a small, low-ceremony system — not a large multi-agent framework, which would be over-engineering for a visibility problem.

## Non-goals

- No Agent Teams or Dynamic Workflow orchestration. The current pain is visibility, not concurrent/parallelizable execution.
- No large roster of role-specific subagents. Two is enough for the pain that exists today.
- No hand-maintained running log. The shared state file is a cache rewritten on each check, not a manually curated document — it can't drift into stale fiction the way a log that's supposed to be updated by hand can.

## Components

### 1. `kovu-state-auditor` subagent (project-level: `.claude/agents/kovu-state-auditor.md`)

**Purpose:** on-demand or session-start preflight that reports current repo state and refreshes the shared state file.

**Description (drives auto-routing):** "Use to check current git/worktree/branch state and running dev processes for KOVU before starting new work, or when asked what's going on, what's running, or whether you're ahead/behind — reports status and updates the shared orchestration state file."

**Scope:** project-level — lives in KOVU's own `.claude/agents/`, since it only needs to reason about this one repo.

**Role:** read-only checker, plus a narrow, single-purpose write.

**Tools:**
- `Read`, `Grep`, `Glob` — unrestricted read access to inspect repo state and existing specs/plans.
- `Bash` — scoped via `settings.local.json` permission allowlist entries, not full shell access. Allowed patterns: `git status`, `git branch -a`, `git worktree list`, `git log -5 --oneline`, `lsof -i`, `ps aux | grep *`. No write-capable git commands (no `commit`, `push`, `checkout`, `reset`, etc.) — the auditor never mutates repo state.
- `Write` — by instruction, restricted to `ORCHESTRATION-STATE.md` only. **Caveat to flag explicitly:** Claude Code's permission system does not let a tool allowlist pin `Write` to a single path — this restriction is enforced by the agent's own instructions, not by a hard sandbox. It is a convention, not a guarantee.

**What it must NOT get:** general-purpose `Bash`, `Edit`, or `Write` to source files. It is a reporter, not an actor.

### 2. `ORCHESTRATION-STATE.md` (shared file, not an agent)

**Location:** `KOVU/ORCHESTRATION-STATE.md`, git-ignored (add to `.gitignore`) since it's a rewritable cache, not a document worth versioning.

**Contents:**
- Current branch
- Open worktrees, with the commit they're parked at and how stale they look
- Uncommitted-changes summary
- Last commit (hash + message)
- Known running dev processes/ports
- Pointer to the most recent spec/plan under `docs/superpowers/`

**Maintenance model:** fully rewritten by `kovu-state-auditor` on each run. Never hand-edited. This keeps it trustworthy — a file nobody has to remember to update can't go stale from neglect.

### 3. `kovu-code-reviewer` subagent (project-level: `.claude/agents/kovu-code-reviewer.md`)

**Purpose:** independent review pass after a feature/fix is implemented, before it's committed.

**Description (drives auto-routing):** "Use after implementing a KOVU feature or fix and before committing — reviews the diff for correctness, test coverage, Firestore security-rule implications, and TDD discipline, without having written the implementation."

**Role:** strictly read-only / reporting. This is the whole point of the agent — it must have no ability to change what it's reviewing, or "review" degrades back into the same pass fixing its own work.

**Tools:**
- `Read`, `Grep`, `Glob`.
- `Bash` — scoped to verification commands only: `git diff`, `npm test`, `npm run lint`. These execute but never mutate source.
- **Must NOT get `Write` or `Edit`, under any circumstance.** Findings get reported back to the main session (e.g. via structured findings output); the main session decides what to fix.

## Orchestration shape: triggered role-based dispatch, not a pipeline

Neither agent is chained to the other. Each fires independently, on its own trigger:

- `kovu-state-auditor` — fires as a **preflight**: at the start of a session, or whenever Mal asks "what's going on" / "what's running."
- `kovu-code-reviewer` — fires **after** implementation is done, **before** commit.
- The actual feature work (TDD implementation) stays in the main session, using the existing brainstorm → plan → TDD skill flow already in use on KOVU. No subagent duplicates that; these two agents wrap around it, they don't replace it.

### Concrete walkthrough: "add a new bonus-task type to KOVU"

1. Main session dispatches `kovu-state-auditor`. It reports: `main` is up to date with `origin/main`, no open worktrees, but there are uncommitted changes across six files plus some untracked directories that were never committed. It rewrites `ORCHESTRATION-STATE.md` with this.
2. Mal decides whether to commit/stash that work first or proceed — an informed choice instead of a forgotten one.
3. Main session runs the existing spec → plan → TDD cycle to implement the feature.
4. Before committing, main session dispatches `kovu-code-reviewer` against the diff. It flags, say, a missing Firestore security-rule test for the new field.
5. Fixes applied, then commit.

## Collision check

No custom subagents currently exist in KOVU's `.claude/agents/` (directory doesn't exist yet) or at `~/.claude/agents/`. Neither proposed name (`kovu-state-auditor`, `kovu-code-reviewer`) collides with the built-in agent types (`claude`, `claude-code-guide`, `Explore`, `general-purpose`, `Plan`, `statusline-setup`).

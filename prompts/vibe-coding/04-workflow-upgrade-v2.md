
# One-Click Upgrade of an Existing Workflow Repo to v2.2 — Prompt (Vibe Coding v2.2)

You now need to upgrade this repo's existing **Vibe Coding development workflow** (to the cross-platform lightweight v2.2).
Strict constraints: **This time, only change workflow specs, command templates, and `.gitignore`; never change any business source code**; preserve the project's original real commands, directory structure, `docs/design-system.md` Tokens, and unarchived Specs; use plain, clear engineering language throughout and do not invent obscure terms.

### Step 1: Inventory the current state (read-only)
Check the following files and state (skip anything that does not exist):
1. The root `AGENTS.md` and each subdirectory's `AGENTS.md`
2. `.gitignore`, `docs/design-system.md`, `docs/specs/` (and `archive/`), `.agents/commands/`
3. Run `git status`, `git worktree list`, and `git log -n 10 --oneline` to understand the currently active branches and recent progress

### Step 2: Carry out the 5 upgrades

#### 1. Upgrade the root `AGENTS.md` (keep it to 85–110 lines)
Keep it concise, with only hard rules and process routing, and fold in the following upgrades:
- **Roadmap and technical Spike**:
  - Requirement ordering, prerequisites, and the current milestone follow `docs/ROADMAP.md` (≤80 lines); read it before writing a Spec.
  - When you hit an unfamiliar API, a performance floor, core feel, or a highly uncertain assumption, first set up a `[Spike]` (time-boxed, skipping Figma and full Review, code disposable by default) and write the 3–5 line validation conclusion back into `docs/ROADMAP.md`; before discarding an experiment branch, if evidence needs keeping, first run `git tag exp/<slug>-evidence <branch>`, then delete the branch.
- **Conditions for direct small changes (replacing the old single-file limit)**:
  - Direct edits allowed (Fast-Track): touches `< 3 files`, does not change the data model / public interfaces / Schema / state machine, and passes local `lint + test`.
  - Exceptions that must go through the full process: as soon as a change touches auth/security, payments/billing, database Migration/Schema, CI/deployment/environment variables, or external contract files, even a 1-line change must have a Spec and a Code Review.
- **Default Subagent auto-execution + manual takeover exceptions + status header**:
  - Remove the A/B multiple-choice at the end of `/plan`; after the Spec is confirmed, simply reply **"go"**, and the current main session only dispatches tasks without changing business code, **passing only file paths** (Spec path, Worktree path, branch name — do not relay chat history), while maintaining a minimal YAML status header at the top of the Spec (`status: planning | building | reviewing | fixing_1 | fixing_2 | halted`, `worktree`, `last_sha`). Note: auto-execution relies on the Prompt to maintain the state machine and drifts easily over multiple rounds, so it is an optional heavyweight piece; when scripts or native orchestration tools are available, prefer deterministic scheduling.
  - **When manual takeover is needed**: Only when you want to switch tools to save quota (e.g. switch to Cursor/OpenCode), need continuous fine-tuning of UI/3D feel, or a `halted` stop triggers and needs human takeover — then manually create a Worktree and pass the Spec path to continue.
- **Pass local checks first + independent Code Review (independent first review + incremental re-review in the same thread) + P0 standard**:
  - Before submitting for Review, the Builder runs the `typecheck + lint + test` from the corresponding subdirectory `AGENTS.md`; while fixing errors, run only local compile/unit tests, and run the full suite before handing in; when reporting to the controller, paste only `PASS/FAIL` and the key errors (≤20 lines). Compile or test errors are fixed by the Builder and do not consume the 2 Review rounds.
  - Tiered independent Code Review uses "three tiers + independent first review + incremental re-review in the same thread": small changes and `[Spike]`s are exempt from review, **routine features only get a lightweight model (`reviewer_fast`)**, and **only high-risk / public-contract / Schema / security changes get a higher-tier heterogeneous model (`reviewer_deep`)**; round 1 opens a new independent read-only session without passing planning/coding chat history, giving by default only `git diff main...HEAD` + the Spec (acceptance criteria and the 4 boundary states) + security red lines, but allowing the Reviewer to read-only search the callers of changed functions and core type definitions (to avoid missing cross-module coupling); the completion gate = `typecheck + lint + test` all green and P0s cleared to zero; after fixing P0s, re-review preferably continues the original round-1 Reviewer thread and sends only the incremental `git diff <last_sha>..HEAD` plus a note on the changes (reusing cache, saving Tokens; do not open a new thread every round — only reopen when the approach changes substantially).
  - **Spec Token saving**: The Spec itself is the implementation plan; do not generate a second duplicate Plan document, give only a 5-line summary and the file path in chat without re-pasting the full text; keep `docs/decisions.md` as a lean index of ≤4 KB.
  - **P0 is strictly limited to 4 categories**: (1) violating the Spec's core acceptance criteria or missing the 4 boundary states; (2) security/permission/data-corruption issues; (3) clear crashes, race conditions, or infinite loops; (4) breaking public interface contracts or bypassing tests. Everything else is P1/Nit and does not trigger the auto-fix loop.
- **UI screenshot self-check and Design System read-only by default**:
  - L1/L2 UI changes must get a screenshot or Preview self-check before submitting for Review (or list the Tokens reused); always put temporary debug screenshots in `screenshots/_tmp/`, ignored by `.gitignore`.
  - `docs/design-system.md` is read-only by default for ordinary business tasks; when a Token truly needs changing, modify it on the branch as a Delta proposal marked `[DS-Update]` with the reason stated, and review it strictly at merge time. The same applies to `docs/architecture.md`: a development branch may propose Delta changes, but casual edits without a proposal are forbidden.
- **Wrap-up and recording lessons learned**:
  - Before merging, first converge to check for gaps (compare the Spec against the code for acceptance criteria and the 4 boundary states, appending gaps as new tasks), then `git rebase main` and re-run local checks; after merging, move the Spec to `docs/specs/archive/`, update `docs/ROADMAP.md`, and clean up the Worktree.
  - If this run hit an environment/tooling pitfall or fixed a P0, distill a 1–2 line permanent lesson into the corresponding subdirectory `AGENTS.md` (no running logs).

#### 2. Create or align `docs/ROADMAP.md` (≤ 80 lines)
Create it if it does not exist; if it exists, reorganize it into 5 sections while preserving the original content (fill it in from the real state found in Step 1; do not invent requirements):
- `## Current Milestone` (goal + the 1–2 risks most needing validation first)
- `## Now` (at most 2–3 items, mapped one-to-one to active Worktrees, marked `[Spike]` or `[Feat]` with the Spec path)
- `## Next` (strictly ordered, at most 5 items, each stating its prerequisites)
- `## Backlog` (undecided ideas, not scheduled yet)
- `## Won't Do / Deferred` (explicitly not doing or deferred, with reasons)

#### 3. Create `.agents/commands/roadmap.md` (`/roadmap`) and sync `/plan`
- Write `.agents/commands/roadmap.md`, switching to a "product + architecture partner" role:
  1. Read `docs/ROADMAP.md`, `git log -n 10 --oneline`, and `git worktree list`, and report current progress and risk points in 3 sentences.
  2. When discussing a new idea or a queue-jump, confirm in order: is it already in `Won't Do` -> does a `[Spike]` need to be split out first -> when `Now` is full, pick one of two (put it in `Backlog` or replace an existing item).
  3. After each discussion, update `docs/ROADMAP.md` directly and keep it `<= 80` lines.
- If `.agents/commands/plan.md` exists, sync in: "read `docs/ROADMAP.md` before writing a Spec, add a YAML status header to new Specs, clarify ambiguous points before freezing and write them back into the Spec, and change the closing guidance to replying 'go' by default plus one line on manual takeover".

#### 4. Cross-platform Worktree and `.gitignore` wrap-up
- No longer depend on Unix `Makefile` scripts; for Worktree isolation, prefer the tool's built-in capability (e.g. T3 / Cursor Worktree), or run `git worktree` according to the current system (macOS Bash / Windows PowerShell).
- Check `.gitignore` and add ignores for `.worktrees/` and the temporary screenshot directory `screenshots/_tmp/`.

#### 5. Deterministic gate scaffolding (Hook / CI + tool-level ignore)
- If the project already has pre-commit / CI, incrementally add to it: block changes to `docs/architecture.md` / `docs/design-system.md` without a Delta proposal note, and block plaintext secrets from being committed; if not, generate a pre-commit config, reusing the real `typecheck / lint / test` check commands.
- Generate or fill in tool-level ignore configs (e.g. `.cursorignore` / `.claudeignore`), blocking `docs/specs/archive/` by default.

### Step 3: Self-check and report
After making the changes, verify and report:
1. Count the lines in the root `AGENTS.md` (confirm 85–110 lines) and `docs/ROADMAP.md` (confirm ≤ 80 lines).
2. Run `git diff --stat` and confirm no business code was changed.
3. List the changed files and the initial `docs/ROADMAP.md` entries awaiting my confirmation.

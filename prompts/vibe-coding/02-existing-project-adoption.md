# Existing Project One-Shot Adoption Prompt (Vibe Coding v2.2)

Help me bring the current existing project onto a lightweight AI development workflow (Roadmap + three-layer `AGENTS.md` + Design Gate + Subagent auto-execution, natively compatible with macOS and Windows, with no dependency on a Unix `Makefile`).

### Strict constraints
1. **Do not touch business code**: Never modify, rename, or move any existing business source or style files.
2. **Scan first, report, then act after confirmation**: Do not create or modify any files yet. First complete the step-one scan and report the plan, and start work only after I reply "confirm".
3. **Write only facts and real commands**: Every build/check command, UI Token, and component path you write in must be verified against real config files and source code; do not invent anything.

---

### Step 1: Scan the repo and report to me (do only this step now)
Scan the current project (and the reference visual drafts/Figma information I attached, if any), run `git status`, `git worktree list`, and `git log -n 10 --oneline`, and briefly report the following 7 items:
1. **Existing AI rules and command directories**: Check `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.claude/commands/`, and `.agents/commands/`; explain which parts of the old rules are worth keeping, and confirm where `/roadmap`, `/plan`, and `/handoff` will live (default `.agents/commands/`).
2. **Module breakdown and real check commands**: Identify the core submodules, list the recommended locations for subdirectory `AGENTS.md` files, and the real, usable `typecheck / lint / test` commands for each module.
3. **Existing progress and first-phase Roadmap draft**: Based on the recent `git log`, active branches/Worktrees, and existing Todos, draft `docs/ROADMAP.md` (do not invent requirements).
4. **Existing UI assets and visual differences (if it includes a frontend/client)**: Scan the existing style/Token locations and the reusable component list; if I provided Figma or screenshots, list the differences from the existing code for me to decide on.
5. **Existing docs and cross-platform Worktree compatibility**: Check `docs/` and `.gitignore` for port conflicts, `.env` sync issues, or temporary screenshots entering the repo when Worktrees run in parallel (do not force-add a Unix `Makefile`).
6. **Project security red line identification**: Check whether it involves reading local external data (e.g. SQLite, JSONL, config files), sensitive credentials, or irreversible write operations.
7. **High-risk file list**: List which directories/Schemas must not skip a Spec even for a 1-line change, and which core changes need re-review by a higher-tier model.

---

### Step 2: After I confirm, create or update the files to the following standard
When I reply "confirm", complete the following 10 items (use plain, clear engineering language throughout; do not invent obscure terms):

#### 1. Root `AGENTS.md` (keep it to 85–110 lines, rules and routing only, no lengthy operating steps, containing 8 sections)
- **1. Priority and process**:
  - Priority: the human's current instruction > security and data red lines > subdirectory `AGENTS.md` > root `AGENTS.md`.
  - **Conditions for editing small changes directly (Fast-Track)**: If a change touches `< 3 files`, does not change the data model / public interfaces / Schema / state machines, and passes local `lint + test`, you may skip the Spec and Worktree and edit in place. **Exceptions that must go through the full process**: If a change touches auth/security, payments/billing, database Migration/Schema, CI/deployment/environment variables, or external contract files, even a 1-line change must have a Spec and a Code Review.
- **2. Roadmap and technical research (Spike)**:
  - Requirement ordering, prerequisites, and the current milestone follow `docs/ROADMAP.md` (≤80 lines); read it before writing a Spec.
  - When unfamiliar APIs, performance/latency floors, core interaction feel, or high-uncertainty assumptions are involved, first set up a `[Spike]` (time-boxed, skipping Figma and full Review, code disposable by default), and write only a 3–5 line verification conclusion back into `docs/ROADMAP.md`; before abandoning an experiment branch, if screenshot evidence needs to be kept, run `git tag exp/<slug>-evidence <branch>` first and then delete the branch; do not merge large batches of process screenshots into `main`.
- **3. Design check (Design Gate) and UI self-check**:
  - Mark the design level at the `/plan` stage:
    - **L0 / L1 (no design needed, or pure micro-interactions/animation)**: Skip Figma, spell out the interaction logic in the Spec, and verify during development via Preview or hot reload.
    - **L2 (new page / complex layout / multi-form-factor adaptation)**: Complete Plan and Design in the same session (split sessions only for 5+ complex pages with major architecture changes); after confirmation, write the final Figma Frame link/Node ID and the 4 edge states (Loading / Empty / Error / Edge) into `docs/specs/<task>.md` before starting to code.
  - **UI screenshot self-check and temp image isolation**: For L1/L2, take screenshots or Preview-check yourself before submitting for Review (or list the reused Tokens); always output temporary debug screenshots to a directory ignored by `.gitignore` (e.g. `screenshots/_tmp/`).
  - **Design System Delta proposal**: `docs/design-system.md` is read-only by default for ordinary business tasks; when a Token genuinely needs to be added or changed, modify it in the branch as an incremental proposal (Delta) marked `[DS-Update]` with the reason stated, subject to strict review at merge time; never silently rewrite it.
- **4. Security and cross-platform Worktree isolation**:
  - Write in the data security red lines that actually apply to this project (e.g. external local data read-only with `mode=ro`, no write locks or reverse writes).
  - Do not develop large features directly on the `main` branch; keep simultaneously active Worktrees to 2–3 (in one-to-one correspondence with `Now` in `ROADMAP.md`). Prefer the tool's built-in Worktree support (e.g. T3 / Cursor), or run `git worktree` for the current system (compatible with macOS Bash and Windows PowerShell, no dependency on a Unix `Makefile`); local services/tests use separate ports, in-memory databases, or temporary directories.
  - Never hardcode local absolute paths, API Keys, Tokens, or private data.
- **5. Documentation and Spec conventions**:
  - Read docs as needed before writing a Spec: must-read are `docs/ROADMAP.md` and `docs/architecture.md`; for architecture choices read `docs/decisions.md` (keep it a lean index, ≤4 KB); for UI read `docs/design-system.md`.
  - Put Specs in `docs/specs/<YYYY-MM-DD>-<task-slug>.md`, with a minimal YAML status header at the top (`status: planning | building | reviewing | fixing_1 | fixing_2 | halted`, `worktree`, `last_sha`). **Save Tokens**: The Spec itself is the implementation plan; do not generate a second, duplicate Plan document, and in chat replies give only a 5-line summary and the file path, without re-pasting the full text.
  - After merging to `main`, move the Spec to `docs/specs/archive/`; use tool-level ignore config (e.g. `.cursorignore` / `.claudeignore`) to hide `archive/` by default, and do not search or read it unless explicitly asked to check history.
  - If an architecture/design assumption turns out to be wrong inside a development branch, you may modify `docs/architecture.md` and `docs/design-system.md` in the branch as an incremental proposal (Delta) (the latter marked `[DS-Update]`), writing only the increment with the reason stated, subject to strict review at merge time; opportunistic edits without a proposal are forbidden.
- **6. Local checks, independent Code Review, and stop conditions**:
  - **Pass local checks first**: Before submitting for Review, the Builder runs the `typecheck + lint + test` from the corresponding subdirectory `AGENTS.md` to green; while fixing errors, run only the relevant compile or a single test class, and run the full suite before final submission; when reporting to the orchestrator, paste only `PASS/FAIL` and the key errors (≤20 lines), not the full long log. Compile or test errors are fixed by the Builder and do not consume the 2 Review rounds.
  - **Tiered independent Code Review (independent first review + incremental re-review in the same thread)**: Small changes and `[Spike]`s are exempt from review; **routine features go only to the lightweight model (`reviewer_fast`)**, and **only changes touching the high-risk list, public contracts, core state machines, Schema, or security go to the higher-tier heterogeneous model (`reviewer_deep`)**. Round 1 must be a new, independent, read-only Reviewer, with no planning/coding chat history passed in; by default give only `git diff main...HEAD` + the Spec (acceptance criteria and the 4 edge states) + the security red lines, but allow the Reviewer to read-only search the callers of changed functions and core type definitions (to avoid missing cross-module coupling); for the re-review after P0 fixes, prefer continuing the original round-1 Reviewer thread with the incremental `git diff <last_sha>..HEAD` and a description of the changes (reusing the Prompt Cache and saving Tokens; do not open a new thread every round, only when the approach changes substantially). When reporting, the Builder pastes the P0/P1 list verbatim; the completion gate = `typecheck + lint + test` all green and P0 cleared to zero, both required.
  - **P0 is strictly limited to 4 categories**: (1) violating the Spec's core acceptance criteria or missing any of the 4 edge states; (2) security/permission/data-corruption issues; (3) clear crashes, race conditions, or infinite loops; (4) breaking public interface contracts or bypassing tests. Everything else is P1/Nit and does not trigger the auto-fix loop.
  - **Deviation confirmation and stop after 3 failures**: If a Spec detail needs adjusting, ask the human to confirm first; if the architecture does not work out or the same error remains unsolved after 3 fix attempts, stop immediately, write the current state into the Spec's `## Handoff Notes`, and provide a kickoff prompt for the next session.
- **7. Execution guidance and wrap-up**:
  - End every stage delivery with `### Next steps`:
    - **After Spec confirmation (auto-execution by default)**: Prompt directly: "Once you have confirmed the Spec looks good, reply **'go'** and a Worktree will be created automatically, with a Subagent completing development and Review."
    - **How auto-execution works (triggered by replying "go")**: The current main session only dispatches tasks and does not change business code, **passing only file paths** (Spec path, Worktree path, branch name; no relaying chat history), and runs through in order: create Worktree -> Builder develops and passes local checks and screenshot self-check -> independent Reviewer reviews -> P0 auto-fix (at most 2 rounds, stop if exceeded) -> converge gap-check (check the code against the Spec's acceptance criteria and 4 edge states, appending gaps as new tasks), updating the Spec's top status along the way. Note: auto-execution relies on the Prompt to maintain the state machine and drifts easily over multiple rounds, so it is an optional heavyweight piece; when scripts or native orchestration tools are available, prefer deterministic scheduling.
    - **When manual takeover is needed**: Only when switching tools to save quota (e.g. to Cursor/OpenCode), when continuous fine-tuning of UI/3D feel is needed, or when a `halted` stop requires human takeover, manually create a Worktree and pass the Spec path to continue.
    - **After development and Review are complete**: Remind me to do a manual smoke test; when architecture, Schema, or security files were changed, remind me to re-review once more with a higher-tier model.
    - **Merge wrap-up**: First `git rebase main` and re-run local checks -> merge and move the Spec to `docs/specs/archive/` -> clean up the Worktree and branch -> update `docs/ROADMAP.md` -> if this round hit an environment/tool pitfall or fixed a P0, distill a 1–2 line pitfall note into the corresponding subdirectory `AGENTS.md`.
- **8. Directories and shortcut entry points**: List `docs/ROADMAP.md`, `docs/architecture.md`, `docs/design-system.md`, `docs/decisions.md`, `docs/specs/`, and the `/roadmap`, `/plan`, `/handoff` paths (do not hardcode specific model names).

#### 2. `docs/ROADMAP.md` (≤ 80 lines)
Create it with 5 fixed sections (based on the real repo state, leaving placeholders where things are yet to be filled in; do not invent requirements):
- `## Current Milestone`, `## Now` (≤3), `## Next` (≤5, with prerequisites), `## Backlog`, `## Won't Do / Deferred` (with reasons).

#### 3. `AGENTS.md` in each core subdirectory
- Include: the module's tech stack and responsibilities, real, runnable local check commands (never delete or alter existing tests or ignore warnings to force a pass), test isolation requirements, and a `## Pitfalls & Rules` section.

#### 4. `docs/architecture.md` (≤ 150 lines)
- Fill it in objectively based on the scan results: core goals, directory and module breakdown, core data flow, the 2–3 most critical data models/Schemas, external dependencies and port conventions.

#### 5. `docs/design-system.md` (if it includes UI, ≤ 80–100 lines)
- Include: core visual Tokens (referencing the real constants in code), the reusable component list (component name + path + purpose), default conventions for the 4 edge states, Figma links, and the `[DS-Update]` read-only rule (if not finalized yet, first create a placeholder template of ≤10 lines).

#### 6. `docs/decisions.md` and `docs/specs/archive/.gitkeep`
- Create the initial `docs/decisions.md` template; set up `docs/specs/archive/`.

#### 7. In-repo shortcut commands (`.agents/commands/`: `roadmap.md`, `plan.md`, `handoff.md`)
- `roadmap.md` (`/roadmap`): Product + architecture partner mode; read `ROADMAP.md` + `git log` + `worktree list`; when discussing a queue-jumping item, check `Won't Do` -> judge whether to split off a `[Spike]` -> when `Now` is full, choose one of two; update `ROADMAP.md` (≤80 lines).
- `plan.md` (`/plan`): First read `AGENTS.md`, `docs/ROADMAP.md`, `docs/architecture.md`, and `docs/decisions.md` (if it includes UI, read `docs/design-system.md`), confirm `[Spike]`/`[Feat]` and the design level (L0/L1/L2), and generate a Spec with a YAML status header; before freezing, clarify first — proactively ask about undefined behavior, edge conditions, acceptance criteria, and other ambiguous points, and write the answers back into the Spec; by default end by prompting me to reply "go".
- `handoff.md` (`/handoff`): Stop immediately, set the status to `halted`, write the current state into `## Handoff Notes`, and provide a kickoff prompt for the next session.

#### 8. Fill in `.gitignore` gaps (cross-platform, zero scripts)
- Do not force-create or modify a Unix `Makefile` (leave Worktrees to the tool's built-in capability or run `git worktree` for the current system).
- Check `.gitignore` and add ignores for `.worktrees/` and the temporary screenshot directory `screenshots/_tmp/`.

#### 9. Legacy rule compatibility wrap-up
- If the project already has a `CLAUDE.md`, merge the valuable rules and then slim it down to a single reference pointing to the root and subdirectory `AGENTS.md` files, avoiding rule conflicts.

#### 10. Deterministic gate scaffolding (Hook / CI + tool-level ignore)
- If the project already has pre-commit / CI, incrementally add to it: block changes to `docs/architecture.md` / `docs/design-system.md` without a Delta proposal explanation, and plaintext secrets entering the repo; if it does not, generate a pre-commit config, with check commands reusing the real `typecheck / lint / test`.
- Generate or fill in tool-level ignore config (e.g. `.cursorignore` / `.claudeignore`) that hides `docs/specs/archive/` by default.

---

### [Optional] Reference visual drafts / Figma information I am providing
- **Does it include UI / will Figma be used**: yes/no
- If design has not started yet, first create `docs/design-system.md` as a placeholder template of ≤10 lines (style direction: [fill in 2 keywords]), and fill it in after the first L2 page is finalized.
- Figma link / Node ID: (delete this line if none)
- Additional notes: (delete this line if none)

Now start executing the step-one scan.

---
name: vibeall-blindrun-coding
description: Coding skill for the VibeAll blindrun. Use when the user asks an agent to change code, add a feature, or fix a bug, and the project has .vibeall/ plus the AGENTS.md route block. Detect standalone vs middleware first, then triage by task semantics. Four deterministic scripts guard mode detection, snapshot before change, verify before delivery, and the four-state UI gate. The agent judges and schedules; it never hand-writes the checks or fakes a script result.
---

# VibeAll Blindrun · Coding

You are working in a project where `blindrun/.vibeall/` has been copied in. This skill governs **when to run which script, how to read its output, and what to do when it fails.** For execution actions — writing code, review, worktree isolation — prefer mature skills/tools already installed in the project; fall back to the flow on this page when none are available.

Script paths are relative to the project root: `.vibeall/core/scripts/<name>.mjs`. All scripts are zero-dependency Node 20+, emit JSON on stdout and a human summary on stderr, and use exit codes `0=pass / 1=problem found / 2=script error`.

## 0. Detect the mode first: detect

**When**: at the start of any coding task, before choosing a flow.

```bash
node .vibeall/core/scripts/detect.mjs
```

JSON: `mode` (`standalone` | `middleware`), `coverage` (`.specify` / `openspec` / Superpowers), `stack` (languages, frameworks, UI, tests), `git` (repo, worktree_in_use, dirty).

- `standalone` → VibeAll owns triage, plan, execution, and acceptance.
- `middleware` → a mature spec/execution skill owns planning. Take its three mount points: inject acceptance criteria into its plan, guard its execution with the scripts below, tighten its review with the P0 rubric. Produce no second Spec, run no second review round, steal no scheduling.

Then triage by semantics, not file count:

| Shape | Route |
| :--- | :--- |
| Micro-tweak (copy/color/spacing, no behavior) | Fast pass: no Spec, checkpoint, edit, verify added diff lines |
| Logic task (behavior/data/API, unclear scope) | One-page Spec, one clarify turn, execute |
| UI task (new screen/major layout) | Design Gate L1/L2, freeze Loading/Empty/Error/boundary first |
| Red-line touch (auth/payments/schema/CI/env/external contract) | Full flow even for one line |

Diff size is a post-hoc check: if a fast pass crosses ~3 files or hits a red-line path, stop and upgrade.

## 1. Snapshot before change: checkpoint

**When**: before touching any source file.

```bash
node .vibeall/core/scripts/checkpoint.mjs --files src/a.js,src/b.tsx
node .vibeall/core/scripts/checkpoint.mjs --files src/db.ts --command "npx prisma migrate deploy"
node .vibeall/core/scripts/checkpoint.mjs --files src/a.js --host-rewind
```

Three downgrade levels, chosen automatically:

- **Git repo** → a lightweight ref `refs/vibeall/checkpoints/<id>` at HEAD; no file copies. If the worktree was dirty, restore returns target files to HEAD, not to their uncommitted state — the script says so.
- **No Git** → copies the target files into `.vibeall/snapshots/<id>/files/`.
- **Host already rewinds** (`--host-rewind`) → no snapshot; high-risk scan plus one record in `.vibeall/checkpoints.jsonl`.

How to read it:
- `risk=HIGH` → read `reasons` back to the user verbatim and wait for confirmation. Never decide on the user's behalf that "this rm -rf is fine".
- `mode` tells you where the rollback lives. To roll back: `checkpoint.mjs --restore <id>`.
- A new file is absent from `backed_up`: that is expected; only existing files are snapshotted.

**Division of judgment**: the script back up and matches rules. Whether a HIGH is acceptable, and whether a Spec is needed, is the agent's call; state the call and the reason to the user.

## 2. Verify before delivery (fallback): verify

**When**: before claiming "done / ready to look at / committed". Run it always, but understand its role: it is the **deterministic fallback when no review pass exists**, and the **deterministic supplement when one does** — not a full pre-delivery physical.

```bash
node .vibeall/core/scripts/verify.mjs
node .vibeall/core/scripts/verify.mjs --files src/a.js,src/b.tsx
node .vibeall/core/scripts/verify.mjs --all      # anti-fake over whole files
node .vibeall/core/scripts/verify.mjs --full     # override review degradation
node .vibeall/core/scripts/verify.mjs --build    # also run typecheck/build
```

How to read it:
- `red` non-empty → **do not deliver.** Reds are the indisputable set: bare secrets, dead local imports, a build failure (only with `--build`), and an empty `catch` added in this diff. Fix each, or explain why it is a false positive (e.g. a fake token inside a test fixture), then rerun.
- `yellow` → judge each one: fix real issues, or state why the context makes it harmless. TODO/mock/localStorage/long `setTimeout`/fake async live here.
- **Scope**: the anti-fake group only looks at lines added in this diff by default; secrets and dead imports are always whole-file. `--all` widens anti-fake to whole files. Outside a git repo the script cannot diff and says it scanned whole files.
- **Build**: `typecheck`/`build` never run automatically. Pass `--build` when you want the compile check; with no CI config, stderr suggests it.
- **Review degradation**: if `AGENTS.md` declares a review/blind-review flow, verify drops to secrets + dead imports (`scan.rules=degraded`) so it does not duplicate the review; `--full` restores the anti-fake scan.
- **Division**: regex belongs to verify; the reviewer checks semantics. Never re-run a regex by eye and never ask verify to judge intent.

## 3. Four-state gate: state-gate

**When**: when the change touches UI files, before delivery.

```bash
node .vibeall/core/scripts/state-gate.mjs --files src/components/List.tsx
```

How to read it:
- `skipped: true` → the input had no UI file. Nothing was checked; do not report it as a pass. Non-UI tasks are expected to skip.
- `missing` contains `empty` / `error` / `loading` / `truncation` → add the branch, or explain in the Spec/reply why that state does not apply.
- `vibe_state_switch=false` → remind the user to wire the `?vibe_state=loading|empty|error` debug switch (Web only).
- Static scanning proves "branch keywords exist", not "the branch is correct". Still click through all four states by eye.

## Plan gate: approval card before edits

Enter the plan gate when **triage says logic/UI/red-line**, not merely when 3+ files are expected. A micro-tweak does not get a card. Also enter it when the user complains about "fixing A breaks B", "it keeps forgetting", or "looping on the same error".

1. Run `checkpoint --files <expected files>` first to get the risk and snapshot id.
2. Post a short **approval card**:
   - Goal: one sentence.
   - Files: list, marking new/modified.
   - Key judgment: why this approach; why alternatives lose.
   - Risk: checkpoint risk/reasons, or the red line touched.
   - Acceptance: verify red-free on added lines + P0 zero + four states (UI).
   - Rollback: checkpoint id/mode.
3. Start only after explicit approval. Do not re-ask once approved; re-issue if the plan changes.

## Failure fallback

- Script exits `2`: paste stderr verbatim, **do not edit the script**, do not skip with "probably fine". Fall back to the equivalent manual action: `cp` the files yourself, or read the diff item by item.
- Node < 20 or the script cannot run: tell the user, use a manual checklist, and note "blindrun scripts did not run" in the reply.
- No `package.json` / not a git repo: the scripts degrade (no compile check, file-copy checkpoint). That is not a failure.

## Mode B notes

When `detect.mjs` reports middleware, the host owns planning and review. Run `checkpoint`/`verify`/`state-gate` around its execution, hand the P0 rubric to its reviewer, and leave branches and worktrees to it. `checkpoint` in a host-managed worktree records the ref and HEAD only; it does not copy files.

## Recommended combos

- **Superpowers**: execution actions — brainstorming, planning, worktree isolation, sub-agent coding and review, wrap-up.
- **GitHub Spec Kit / OpenSpec**: Spec generation, structure, and archiving. If a project already runs one, do not stack a second.
- **What VibeAll owns**: mode detection, semantic triage, the three script call sites, the P0 and four-state acceptance bar.

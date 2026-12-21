---
name: vibeall-blindrun-coding
description: Coding skill for the blindrun skeleton. Use when the user asks an agent to change code, add a feature, or fix a bug, and the project has .vibeall/ plus the AGENTS.md route block. Three deterministic scripts guard "snapshot before change", "verify before delivery", and "four-state gate"; the agent makes judgments and schedules, never hand-writes the checks. A plan gate (3+ files or a red-line touch) must produce an approval card and wait for the user before any edit.
---

# VibeAll Blindrun · Coding

You are working in a project where `blindrun/.vibeall/` has already been copied in. This skill governs three things only: **when to run which script, how to read its output, and what to do when it fails.** For execution actions — writing code, review, worktree isolation — prefer mature skills/tools already installed in the project; fall back to the flow on this page when none are available.

Script paths are relative to the project root: `.vibeall/core/scripts/<name>.mjs`. All scripts are zero-dependency Node 20+, emit JSON on stdout and a human summary on stderr, and use exit codes `0=pass / 1=problem found / 2=script error`.

## The three hard actions

### 1. Snapshot before change: checkpoint

**When**: before touching any source file. Run it even for small Fast-Track edits; for changes touching auth/payments/database/CI, run it and read `risk` first.

```bash
node .vibeall/core/scripts/checkpoint.mjs --files src/a.js,src/b.tsx
# Include the intended command so the script can judge its risk.
node .vibeall/core/scripts/checkpoint.mjs --files src/db.ts --command "npx prisma migrate deploy"
```

How to read it:
- `risk=HIGH` → read `reasons` back to the user verbatim and wait for confirmation. Never decide on the user's behalf that "this rm -rf is fine".
- A file you intend to edit is missing from `backed_up` → add it to `--files` and rerun, or confirm it is a new file.
- To roll back a bad change: `node .vibeall/core/scripts/checkpoint.mjs --restore 003`.

**Division of judgment**: the script only backs up and matches rules. Whether a HIGH is acceptable, and whether a Spec is needed, is the agent's call; state the call and the reason to the user.

### 2. Verify before delivery (fallback): verify

**When**: before claiming "done / ready to look at / committed". Run it always, but understand its role: it is the **deterministic fallback when no review pass exists**, and the **deterministic supplement when one does** — not a full pre-delivery physical. Real builds are expensive and overlap with a human review, so they are opt-in.

```bash
node .vibeall/core/scripts/verify.mjs --files src/a.js,src/b.tsx
# Without --files it defaults to files in git diff
node .vibeall/core/scripts/verify.mjs
node .vibeall/core/scripts/verify.mjs --all      # anti-fake over whole files
node .vibeall/core/scripts/verify.mjs --full     # override review degradation
node .vibeall/core/scripts/verify.mjs --build    # also run typecheck/build
```

How to read it:
- `red` non-empty → **do not deliver.** Reds are the indisputable set: bare secrets, dead local imports, a build failure (only with `--build`), and an empty `catch` added in this diff. Fix each, or explain to the user why it is a false positive (e.g. a fake token inside a test fixture), then rerun.
- `yellow` → judge each one: fix real issues, or state why the context makes it harmless. TODO/mock/localStorage/long `setTimeout`/fake async live here.
- **Scope**: by default the anti-fake group only looks at lines added in this diff; secrets and dead imports are always whole-file. `--all` widens anti-fake to whole files. Outside a git repo the script cannot diff and says it scanned whole files.
- **Build**: `typecheck`/`build` never run automatically (60s timeout each). Pass `--build` when you want the compile check; when there is no CI config, stderr suggests it.
- **Review degradation**: if `AGENTS.md` declares a review/blind-review flow, verify drops to secrets + dead imports only (`scan.rules=degraded`) so it does not duplicate the review; pass `--full` to restore the anti-fake scan.
- `green` → only compile checks that actually ran via `--build`; cite them. Empty `green` without `--build` is normal.

**Division of judgment**: the script provides evidence (file/line/message), not conclusions. Which red is a must-fix and which yellow is fixture noise is the agent's call, stated in the reply.

### 3. Four-state gate: state-gate

**When**: when the change touches UI files (components, pages, render-related styling). Run it before delivery. Pure backend/script changes do not need it.

```bash
node .vibeall/core/scripts/state-gate.mjs --files src/components/List.tsx
```

How to read it:
- `missing` contains `empty` / `error` / `loading` / `truncation` → go back and add the branch, or explain in the Spec/reply why that state does not apply.
- `vibe_state_switch=false` → remind the user to wire the `?vibe_state=loading|empty|error` debug switch. For non-UI files the script degrades to `boundary_checklist`; self-check against it.
- Static scanning only proves "branch keywords exist", not "the branch is correct". Still click through all four states by eye.

## Plan gate: approval card before edits

Enter the plan gate when any of these holds — **do not edit code directly**:

- expected to touch 3+ files;
- touches auth/security, payments/billing, database schema/migration, CI/deploy/env vars, or an external contract;
- the user is already complaining about "fixing A breaks B", "it keeps forgetting", or "looping on the same error".

Plan-gate flow:

1. Run `checkpoint --files <expected files>` first to get the risk and snapshot id.
2. Post an **approval card** in chat (not a long essay):

```
### Plan Gate · Awaiting Approval
- Goal: <one sentence>
- Files: <list, marking new/modified>
- Key judgment: <why this approach; why the alternatives lose>
- Risk: <checkpoint risk / reasons, or the red line touched>
- Acceptance: verify all green + state-gate four states complete (if UI)
- Rollback: checkpoint <snapshot_id>
Reply "approve" to begin; reply with changes to revise the plan first.
```

3. Start only after explicit approval. Do not re-ask once approved; re-issue the card if the plan changes.

## Failure fallback

- Script exits `2` (internal error): paste stderr verbatim to the user, **do not edit the script**, and do not skip with "probably fine". Fall back to the equivalent manual action: if checkpoint fails, `cp` the files yourself; if verify fails, run typecheck manually and read the diff item by item.
- Node < 20 or the script cannot run: tell the user, fall back to a manual checklist (read the diff, run the project's own checks), and note "blindrun scripts did not run" in the reply.
- No `package.json` / not a git repo: the scripts degrade (skip compile check, back up files directly). That is not a failure.

## Recommended combos

- **Superpowers**: owns execution actions — brainstorming, planning, worktree isolation, sub-agent coding and review, wrap-up. Use it as the execution layer when installed.
- **GitHub Spec Kit / OpenSpec**: owns Spec generation, structure, and archiving. If a project already runs one, do not stack a second.
- **What VibeAll blindrun owns**: judgment and acceptance — when to run checkpoint/verify/state-gate, how to judge red/yellow, when the plan gate opens, the P0 and four-state acceptance bar. Execution goes to the tools above; VibeAll does not reinvent them, and the fallback flow on this page covers their absence.

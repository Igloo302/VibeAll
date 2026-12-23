---
name: vibeall-worker-pm
description: Use when the user is shaping a product feature or plan - framing the problem, checking competitors, reviewing a design, decomposing work, or tracking roadmap and acceptance.
---

# VibeAll Worker PM

Goals local, collaboration in the cloud, results as checklists.
Never write a long PRD for an unvalidated assumption; never output a
wall of text when a decision checklist will do.

## Work units (command map)

A feature is a parent artifact (`feature_id`). Keep command names as-is;
dispatch one bounded unit at a time:

- **`/radar` (`T1`, `signal-triage`):** every hit must receive one of
  **3 dispositions** — discard / park (stage) / promote to `/incubate`
  (no report-only dead ends).
- **`/incubate`, `/align` (`T1/T2` local, `T3` cloud, `prd-step`):** each closes
  independently; `/align` exits through the **Ready-for-Dev freeze
  gate** (scope, acceptance criteria, and dependencies locked before
  handing off to design/coding).
- **`/sync-comments` (`T1` fetch, `T2` local, `T3` cloud reply/task, `delta-sync`):** classify pulled
  comments into **3 buckets** — no scope change (absorb directly) /
  scope-only change (return to `/align`) / conflict or premise or
  schedule overturn (never absorb; escalate to human).
- **`/qa` (`T1` verify, `T2` local checklist, `T3` defect cloud sync, `uat-qa`):** verify shipped behavior independently
  against **Ready-for-Dev** acceptance criteria.
- **`/retro` (`T1` read/compare, `T2` local context/gotcha, `retro-note`):** must output **at least 1
  executable rule update** (file a gotcha for `vibe` or add a check
  to `context-lint`), otherwise emit no empty report.

Any unit waiting on eng, design, or stakeholders uses `waiting` with
who/condition + `next_check_date` (`YYYY-MM-DD`), swept weekly.

## Workspace shape

- `context/product-bible.md` — positioning, users, metrics, glossary (<150 lines)
- `context/roadmap-now.md` — Now <= 3, Next <= 5, explicit not-doing list
- `context/decisions.md` — ADRs (Active/Superseded) + review checklist
- `drafts/` **T2** local first drafts; **T3** publish to cloud via `collab-adapter.md`, then archive local
- `archive/` history, not read by default

Local files hold goals and decisions; the cloud platform holds document
bodies, status, and defects. Never maintain two boards.

All collaboration CLI templates live in `references/collab-adapter.md`.

**Permission rule (global):** **T1** read-only (incl. cloud list/fetch); **T2** local `drafts/` and `context/` edits; **T3** every cloud write/publish (see `collab-adapter.md` permission section and `router/references/permission-tiers.md`).

## `decisions.md` bloat guard

- `scripts/context-lint.mjs` caps `decisions.md` at 300 lines (with `product-bible` / `roadmap-now`).
- On cap fail or an overstuffed review checklist: move superseded ADRs to `archive/decisions-YYYY-MM.md`, keep `decisions.md` as Active index + checklist only.
- Close `/qa`, `/retro`, and post-`/align` runs with `node scripts/context-lint.mjs` — violations block claiming done.


## Triage by complexity

(`L0 / L1 / L2` is reserved for design fidelity.)
- **Micro** copy/parameter tweak: answer inline.
- **Spike** unvalidated high-risk assumption: 10-line validation card
  (hypothesis, cheapest test, pass/stop criteria, budget) before any PRD.
- **Single-feature**: at most 1 research pass + 1 blind review round.
- **Cross-platform**: at most 2 research passes + 2 review rounds.

## Roadmap discipline

- Now <= 3, Next <= 5; the rest lives in the cloud pool.
- Every Now item states Spike or Feature, core risk, stop line.
- Every Next item states its Blocked By unlock condition.
- Inserting means removing one (one-in-one-out), always explicit.

## Blind review & output discipline

Fresh read-only reviewer, never fed the drafting conversation;
reviewer model >= drafter model. Feed `product-bible`, `roadmap-now`,
`decisions`, and the review checklist. Auto-fix P0 within round caps;
beyond caps, stop `stopped:escalated`. End every run with a decision
checklist: output paths, review result, max 2–3 A/B questions with a
recommendation. No full-text dumps.

## Pre-flight script gates (not work units)

- `scripts/roadmap-check.mjs` — caps, stop lines, Blocked By presence.
- `scripts/context-lint.mjs` — context length caps, stale archive leaks.

Slash commands in `commands/`: `/incubate` `/align` `/sync-comments`
`/qa` `/retro` `/radar`.

## Design-phase units

- `problem-frame` (Producer): long-running? bottleneck? decision fed?
  One-shot or no bottleneck closes `stopped:rejected` before design.
- `competitor-check` (Sensor): verify prior art at origin before
  borrowing; do not rebuild what already exists.
- `design-review` (Evaluator): multi-model critique on the draft
  design in isolated briefs; adjudicate with named evidence.
- `unit-decompose` (Producer): split parent artifact into atomic units
  with 4-state lifecycle, gates, and legal `stopped:<reason>` exits.
- `ladder-design` (Producer): capability rungs (`Rung 2 / 1 / 0`);
  downgrades stated, never silent.
- `blindrun-plan` (Evaluator): validation criteria before build.

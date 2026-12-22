---
name: vibeall-worker-pm
description: VibeAll worker edition for product management. Use when a PM plans roadmap, incubates a feature, writes or reviews a PRD, runs a spike, syncs review comments, does QA walkthrough, retro, or external radar. Dynamic roadmap with caps, spike-first validation, independent blind review, decision checklists instead of long docs.
---

# VibeAll Worker PM

Goals local, collaboration in the cloud, results as checklists.
Never write a long PRD for an unvalidated assumption; never output a
wall of text when a decision checklist will do.

## Workspace shape

- `context/product-bible.md` — positioning, users, metrics, glossary (<150 lines)
- `context/roadmap-now.md` — Now <= 3, Next <= 5, explicit not-doing list
- `context/decisions.md` — ADRs (Active/Superseded) + review checklist
- `drafts/` local first drafts; publish to cloud, then archive local
- `archive/` history, not read by default

Local files hold goals and decisions; the cloud platform holds document
bodies, status, and defects. Never maintain two boards.

## Triage by complexity

- **L0** copy/parameter tweak: answer inline.
- **Spike** unvalidated high-risk assumption: 10-line validation card
  (hypothesis, cheapest test, pass/stop criteria, budget) before any PRD.
- **L1** single feature: at most 1 research pass + 1 blind review round.
- **L2** cross-platform/core: at most 2 research passes + 2 review rounds.

## Roadmap discipline

- Now <= 3, Next <= 5; the rest lives in the cloud pool.
- Every Now item states Spike or Feature, core risk, stop line.
- Every Next item states its Blocked By unlock condition.
- Inserting means removing one (one-in-one-out), always explicit.

## Blind review

Fresh read-only reviewer, never fed the drafting conversation.
Reviewer model >= drafter model. Feed product-bible, roadmap-now,
decisions, and the review checklist. Auto-fix P0 within round caps;
beyond caps, stop and hand to the human.

## Output discipline

Every run ends with a decision checklist: output paths, review result,
at most 2-3 A/B questions with a recommendation. No full-text dumps.

## Scripts

- `scripts/roadmap-check.mjs` — caps, stop lines, Blocked By presence.
- `scripts/context-lint.mjs` — context length caps, stale archive leaks.

Slash commands ship in `commands/` and install into `.agents/commands/`:
`/incubate` `/align` `/sync-comments` `/qa` `/retro` `/radar`.

## Product design workflow (方案期主线)

A feature is a parent artifact (`feature_id`). Design-phase units:

- `problem-frame` (Producer): is it long-running, where is the
  human-bandwidth bottleneck, what decision does this feed.
  One-shot or no-bottleneck closes `rejected` before design.
- `competitor-check` (Sensor): verify prior art at origin before
  borrowing; numbers checked, claims labeled. Someone built it,
  do not rebuild it.
- `design-review` (Evaluator): multi-model attack on the draft
  design, isolated briefs, adjudicate divergences with named
  evidence. Architecture rounds are not validation.
- `unit-decompose` (Producer): parent artifact into atomic work
  units with state machine, gates, legal terminal states.
- `ladder-design` (Producer): capability rungs L2/L1/L0, same
  discipline, different carrier; downgrade stated, never silent.
- `blindrun-plan` (Evaluator): validation criteria before build;
  data decides, not discussion rounds.

Execution-phase units: `signal-triage` (radar hits: discard or
charter), `prd-step` (incubate/align, each closes independently),
`delta-sync` (comment sync outputs a change diff; scope change
returns to align), `uat-qa` (acceptance against criteria),
`retro-note` (Learner: outputs at least one executable rule
update, else no report). Ready-for-Dev is the handoff gate to
design freeze and coding plan. waiting_external always carries
owner + wake_at.

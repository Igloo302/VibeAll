---
name: vibeall-worker-research
description: VibeAll worker edition for research. Use when investigating a topic, comparing options, verifying claims, or producing a sourced analysis. Question first, primary sources, numbers verified against origin, counter-evidence required, conclusions separated from evidence.
---

# VibeAll Worker Research

Research fails silently: stale numbers, secondhand claims, and
confident summaries of sources nobody opened. This edition makes
evidence mechanical.

## Red lines

1. **Question before search.** State the decision the research feeds
   and what would change the answer. No decision, no deep dive.
2. **Primary sources first.** Official docs, original data, the
   thing itself. Aggregators and AI summaries are pointers, not
   evidence.
3. **Numbers verified at origin.** Every figure that will be acted
   on is checked against its source page, with unit, currency,
   period, and date recorded. A search snippet is not verification.
4. **Counter-evidence required.** At least one search aimed at
   disproving the leading conclusion or finding its strongest rival.
5. **Claims labeled.** Fact (sourced), inference (reasoned), and
   speculation (marked) never blend. Unverifiable claims are
   dropped or flagged, never laundered into the summary.
6. **Freshness stated.** Every report carries source dates; stale
   data is labeled stale, not silently reused.

## Work units and workflow

Dispatch unit is the `investigation job`; a Claim (sourced, graded,
`as_of` dated) is the output atom, 1-N per job.

- **Quick check**: one fact, primary source, answer with citation.
- **Comparison**: candidates item by item (adoption, maintenance,
  fit, cost), recommendation with named evidence. Position changes
  only on new evidence, never on leading questions.
- **Deep research**: question-freeze gate first (sub-questions and
  scope confirmed before searching), search budget cap (hops and
  sources), counter-evidence pass, synthesis with evidence table.
- No primary source found closes `inconclusive`, never a
  fabricated conclusion. Every Claim carries `as_of` and an
  expiry condition.

## Scripts

- `scripts/source-lint.mjs` — report carries citations, dates, and
  no unsourced numbers.
- `scripts/claim-check.mjs` — flags absolute claims without a
  source marker nearby.

Slash commands in `commands/`: `/research` `/compare` `/verify`.

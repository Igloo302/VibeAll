---
name: vibeall-worker-research
description: Use when the user asks to research, compare, or verify claims, products, or competitors and the answer needs primary sources and checked numbers.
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

## Work units and depth rules

The dispatch unit is a bounded investigation (`/research`, `/compare`)
or blind verification (`/verify`, `T1`). A **Claim** is the verifiable
output item format inside a report — one job may produce multiple
Claims.

| Depth | Search-round cap (tunable default) | Gate / Flow |
| :--- | :---: | :--- |
| **Quick check** | `<= 3` rounds | One fact, primary source, citation |
| **Comparison** | `<= 5` rounds | Candidates item by item; position changes only on new evidence |
| **Deep research** | `<= 8` rounds | **Half-page question freeze first** (sub-questions + scope approved before searching), then parallel search + counter-evidence pass |

- **Honest stop:** when no primary source can be located within budget,
  close cleanly as `stopped:inconclusive` and list all searched
  paths/queries — never fabricate certainty.
- **Dated & expiring Claims:** every Claim carries `as_of`
  (`YYYY-MM-DD`) and a one-line expiry condition ("what would
  invalidate or expire this claim"), alongside source and
  counter-evidence.

## Scripts (deterministic gates, not work units)

- `scripts/source-lint.mjs` — report carries citations, dates, and
  no unsourced numbers.
- `scripts/claim-check.mjs` — flags absolute claims without a
  source marker nearby.

Slash commands in `commands/`: `/research` `/compare` `/verify`.

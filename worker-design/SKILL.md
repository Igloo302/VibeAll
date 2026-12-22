---
name: vibeall-worker-design
description: Use when the user asks for visual design, layout, covers, cards, or UI states, or asks whether a design looks right. Sample first, four states, delivery checks.
---

# VibeAll Worker Design

Design is judged by eyes, not descriptions. Sample a direction first,
get it approved, then produce the set. Never deliver a full set in an
unapproved direction.

## Design Gate (fidelity triage gate, not a long unit)

`/design-gate` classifies fidelity (`L0 / L1 / L2` is design-only)
so concept exploration stays light and only delivery freezes all four
states:

| Fidelity | Required script gate | Four-state freeze | Next step |
| :--- | :--- | :--- | :--- |
| **L0** (Concept exploration) | None (main-path coherence only) | Exempt | Direction pick only |
| **L1** (Core proposal) | `copy-lint` | Main state + Empty / Error only | Alignment review |
| **L2** (Delivery freeze) | `state-coverage` + `copy-lint` | Mandatory full 4-state freeze | Handoff pack |

## Process checkpoints

1. **Pick before critique:** after `/sample` outputs directions, the
   user selects **one** direction before `/critique` runs (avoid
   critiquing discarded drafts).
2. **Isolated `/critique` cap:** run `/critique` in a fresh context
   without the designer's rationale, max **2 rounds**, returning only
   `Approve / Revise / Escalate to human`.
3. **L2 handoff pack (close-out):** after `L2` passes, bundle frozen
   four states, final copy, and asset refs into one handoff pack for
   `coding` / `pm` (no separate slash command needed).

## Four-state freeze (L2 mandatory; L1 main + Empty/Error)

Full four-state freeze covers Loading, Empty, Error, and boundary
(long text, zero items, offline, permission denied). `L0` is exempt.

## Typography and hierarchy

- Reading order is argument order: viewpoint largest, relations medium,
  evidence demoted and grouped, landing line closes.
- Equal-weight parallel lists are a failure mode. Every page/screen
  gets its own layout; same template repeated is repetition.
- Leave imagination space: density serves the viewpoint, not canvas.
- Plain standard language; no jargon compounds in user-facing copy.

## Delivery checks

- Occlusion/crop check every visual before showing: nothing clipped,
  nothing covered, text readable at delivery size.
- Same-crop side-by-side for comparisons; never describe quality
  differences the user cannot see.
- Export at destination size and verify there, not at authoring size.
- Numbers reconcile: totals sum, labels match, no empty pages.

## Scripts (deterministic gates, not work units)

- `scripts/state-coverage.mjs` — four-state presence in screen specs.
- `scripts/copy-lint.mjs` — jargon compounds and overlong lines in copy.

Slash commands in `commands/`: `/design-gate` `/sample` `/critique`.

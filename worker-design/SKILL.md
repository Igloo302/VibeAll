---
name: vibeall-worker-design
description: VibeAll worker edition for design. Use when designing UI screens, flows, design systems, prototypes, or reviewing visual quality. Design Gate levels, four-state freeze, typographic hierarchy over equal-weight lists, sample-first direction checks, occlusion and crop verification before delivery.
---

# VibeAll Worker Design

Design is judged by eyes, not descriptions. Sample a direction first,
get it approved, then produce the set. Never deliver a full set in an
unapproved direction.

## Design Gate

- **L0** copy/spacing tweak: direct edit, before/after check.
- **L1** single screen/flow change: freeze four states first
  (Loading / Empty / Error / boundary), one direction sample.
- **L2** new surface or design-system change: 2-3 direction samples,
  user picks, then build the set in the picked direction only.

## Four-state freeze

Every screen spec states Loading, Empty, Error, and boundary
(long text, zero items, offline, permission denied) before visuals.
A state not designed is a state that ships broken.

## Typography and hierarchy

- Reading order is argument order: viewpoint largest, relations medium,
  evidence demoted and grouped, landing line closes.
- Equal-weight parallel lists are a failure mode. Every page/screen
  gets its own layout; same template repeated is repetition.
- Leave imagination space: do not fill the design. Density serves the
  viewpoint, not the canvas.
- Plain standard language; no jargon compounds in user-facing copy.

## Delivery checks

- Occlusion/crop check every visual before showing: nothing clipped,
  nothing covered, text readable at delivery size.
- Same-crop side-by-side for comparisons; never describe quality
  differences the user cannot see.
- Export at destination size and verify there, not at authoring size.
- Numbers reconcile: totals sum, labels match, no empty pages.

## Scripts

- `scripts/state-coverage.mjs` — four-state presence in screen specs.
- `scripts/copy-lint.mjs` — jargon compounds and overlong lines in copy.

Slash commands in `commands/`: `/design-gate` `/sample` `/critique`.

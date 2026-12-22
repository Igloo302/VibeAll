# Pipeline capability ladder

Not every host supports cross-model subagents, and not every user
has multiple model quotas. The pipeline shape adapts; the
discipline does not. Router probes host capability and user budget
first, picks a rung, and states the cost of the rung plainly. (`L0 / L1 / L2` is reserved for design fidelity.)

## Rung 2 — Full (supervised, cross-model)

Plan session supervises: same session dispatches build and blind
review as cross-model subagents. Parent decides at checkpoints
only, never reads full logs; subagents return compressed
conclusion + evidence. Blind review stays isolated: spec + diff
only, parent never feeds its reasoning. Highest quality, highest
cost. Requires subagent-capable host + multiple models.

## Rung 1 — Single model, separate sessions (default)

One model, plan/build/review as separate cold-start sessions.
Handoff is files: spec on disk, diff for review. Blindness comes
from context isolation, not heterogeneity. Works in most coding
tools; this is the default rung for a one-model user.

## Rung 0 — Single session

One conversation window only. Simulate isolation with files: plan
writes the spec, context resets or compacts, build re-reads the
spec; review reads spec + diff only, never the build reasoning.
Quality discounted, flow unbroken. Honest label: no true blind
review at this rung.

## Invariants at every rung

Spec lands on disk before build. Blind review isolation. Callback
compression. Close-out checklist. Tier 3 gates. What changes is
only the execution carrier, never the gates.

## Selection

Detect: subagent support, model count, user budget, task risk.
High-risk modules prefer Rung 2 when available; routine work at Rung 1
is fine. Never silently downgrade: report the rung and what it
costs in quality.

> **FROZEN:** owner has removed this domain from `router/SKILL.md` dispatch table; file kept for reference.

# Router domain module: design

Load only when the job is design. Worker: `vibeall-worker-design`.

- `/design-gate` is a fidelity triage gate (not a long unit):
  `L0` concept (no script gate, four-state exempt, direction pick),
  `L1` core proposal (`copy-lint`, main + Empty/Error, alignment),
  `L2` delivery freeze (`state-coverage` + `copy-lint`, full 4-state
  freeze, handoff pack for `coding` / `pm`).
- Checkpoints: user picks one `/sample` direction before `/critique`;
  `/critique` runs isolated, max **2** rounds, returning only
  `Approve / Revise / Escalate to human`.
- Never dispatch a full set in an unapproved direction.
- Banned words in chat: design gate levels, state freeze internals.
  Say: here is the direction, tell me if this feel is right.

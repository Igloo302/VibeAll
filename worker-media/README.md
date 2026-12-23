> **FROZEN (owner):** not in router dispatch table; files kept for personal use only.

# VibeAll Worker Media (v0.1)

Execution layer for self-media operations: topic, draft, visuals,
publish gate, data review. Style baseline from the account itself,
platform limits as hard gates, publish only with approval.

- `SKILL.md` — red lines and pipeline triage.
- `commands/` — /topic /draft /publish /review-data.
- `scripts/` — post-lint, published-check. Zero-dependency Node 20+.

Provisioned by the router only into media work, judge-then-confirm.

# VibeAll Worker PM (v0.1)

Execution layer for product management: dynamic roadmap with caps,
spike-first validation, blind review, decision checklists.
Derived from Larry's Vibe PM v1 practice; English-first.

- `SKILL.md` — triage, roadmap discipline, review and output rules.
- `commands/` — /incubate /align /sync-comments /qa /retro /radar,
  installed into the project `.agents/commands/`.
- `scripts/` — roadmap-check (caps, stop lines, Blocked By),
  context-lint (length caps). Zero-dependency Node 20+.
- `templates/` — roadmap-now, product-bible starters.

Provisioned by the router only into PM workspaces, judge-then-confirm.
Blind-run criteria to be set after first real use.

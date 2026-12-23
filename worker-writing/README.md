> **PROVISIONAL (owner):** writing domain in router table; behavior may change.

# VibeAll Worker Writing (v0.2)

Standalone writing edition. A piece is a parent artifact linked by
`doc_id`, processed as three bounded units:

1. `outline-canon-diff` (`/outline`, `T1/T2`) — `vault-index` anchor + outline + new-canon diff (**G1a** human approval before drafting).
2. `draft` (`/draft-piece`, `T2`) — style-baseline draft + internal `prose-lint` and `vault-lint` (max 2 repair attempts) + **G1b** emergent-setting delta.
3. `canon-commit` (`T3`) — human-confirmed vault write + `vault-index` refresh.

Outward publishing routes to `worker-media` (`/publish`, `T3`); if media is owner-frozen, use `worker-media/commands/publish.md` manually with `T3` confirmation (see `SKILL.md`).
Its three zero-dependency Node 20+ scripts (`vault-index.mjs`,
`prose-lint.mjs`, `vault-lint.mjs`) live under `scripts/`.

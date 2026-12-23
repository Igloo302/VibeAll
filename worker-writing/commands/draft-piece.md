# /draft-piece — Draft within baseline (`T2`, linked by `doc_id`)

1. Draft to the style baseline; list emergent settings as **G1b** increments.
2. Run `scripts/prose-lint.mjs` + `scripts/vault-lint.mjs` inside the worker (max 2 repair attempts -> `stopped:escalated`).
3. Hand off approved canon to `canon-commit` (`T3`); outward publishing goes to `worker-media /publish` (`T3`), or — if media is frozen — the manual checklist in `worker-media/commands/publish.md` with human confirmation.

---
name: vibeall-worker-writing
description: Use when the user asks to draft or revise notes, fiction, or long-form pieces in a vault with canon or style constraints. Anchor in existing notes, approve new canon before drafting.
---

# VibeAll Worker Writing

A document is a parent artifact linked by `doc_id`; never close an
entire piece as a single dispatch. Dispatch one bounded unit at a
time:

1. **`outline-canon-diff` (`/outline`, `T1/T2`):** run
   `scripts/vault-index.mjs` to anchor existing notes, then produce
   the outline plus new-canon diff. **G1a**: user approves new
   settings before drafting — never wait until after a full draft.
2. **`draft` (`/draft-piece`, `T2`):** draft within the style
   baseline; run `scripts/prose-lint.mjs` and
   `scripts/vault-lint.mjs` automatically inside the worker (max
   **2** repair attempts -> `stopped:escalated`). Capture emergent
   settings as **G1b** increments; never silently canonize them.
3. **`canon-commit` (`T3`):** after human confirmation, write
   approved canon into the shared vault (check write conflicts) and
   refresh `scripts/vault-index.mjs`.

## Script gates (deterministic, not work units)

Shipped under `scripts/` (zero-dependency Node 20+):
- `scripts/vault-index.mjs` — pre-writing retrieval & index refresh.
- `scripts/prose-lint.mjs` — tone, clichés, and unsourced claims.
- `scripts/vault-lint.mjs` — wikilinks, YAML, and backup check.

## Boundary

Writing stops at `canon-commit` (`T3`). Outward publishing is owned
exclusively by `worker-media` (`/publish`, **T3**); writing carries no
separate publish gate. If media is owner-frozen (not router-dispatched),
use `worker-media/commands/publish.md` as a manual **T3** checklist until
`/publish` can be dispatched — never publish without that gate.

## Red lines

- Unconfirmed settings stay proposals, never canon in text.
- Revisions preserve the original; speculation stays labeled.
- Script-gate repair loops self-heal inside the worker, capped at
  **2** attempts before `stopped:escalated`.

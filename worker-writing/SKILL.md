---
name: vibeall-worker-writing
description: Use when the user asks to draft or revise notes, fiction, or long-form pieces in a vault with canon or style constraints. Anchor in existing notes, approve new canon before drafting.
---

# VibeAll Worker Writing

A piece is a parent artifact. Units:

- `outline-canon-diff` (Producer): anchor in existing notes
  (vault-index), outline plus new-canon diff. **G1a**: user
  approves new settings before drafting, never after.
- `draft` (Producer): write within style baseline; settings that
  emerge mid-draft are captured as G1b increments, not silently
  canonized.
- `canon-commit` (Committer, Tier 3): land approved canon into the
  shared vault; check write conflicts; refresh the index after.
- Script gates (shipped under `scripts/`, zero-dependency Node 20+):
  `scripts/prose-lint.mjs` (tone, unsourced claims),
  `scripts/vault-lint.mjs` (wikilinks, YAML), and
  `scripts/vault-index.mjs` (pre-writing retrieval). Gates, not units,
  copied from the blindrun core scripts.
- Outward publishing is media's `publish` unit. Writing stops at
  canon-commit; one publish gate for the whole suite.

Red lines: unconfirmed settings stay proposals, never canon in
text; revisions keep the original; speculation labeled; lint
repair loops capped by max_attempts, then escalate.

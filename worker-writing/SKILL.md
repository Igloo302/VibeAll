---
name: vibeall-worker-writing
description: VibeAll worker edition for writing in a vault. Use when drafting notes, fiction, or long-form pieces with canon/style constraints. Anchor in existing notes, G1 approval before drafting new canon, lint before landing, outward publishing belongs to media.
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
- Script gates: prose-lint (tone, unsourced claims), vault-lint
  (wikilinks, YAML). Gates, not units.
- Outward publishing is media's `publish` unit. Writing stops at
  canon-commit; one publish gate for the whole suite.

Red lines: unconfirmed settings stay proposals, never canon in
text; revisions keep the original; speculation labeled; lint
repair loops capped by max_attempts, then escalate.

# Permission tiers

Load before any action that writes, spends, merges, or changes direction.


Judge every action on three criteria: reversibility, direction
change, external side effects or extra cost.

**Tier 1 — close the loop silently.** Local, reversible, inside the
approved plan, per the routing table: read-only scouting, dispatch by
routing table, local verification and 1-2 rounds of small self-repair,
standard P0 review loop (blind review -> fix -> local tests ->
incremental re-review, 1-2 rounds), state persisted to files.
Mention the result at delivery; do not interrupt.

**Tier 2 — proceed, but tell the user.** Non-blocking one-line
broadcast: model downgrade/upgrade or fallback (name the actual
model), skipped verification (say what did not run; never claim
"all tests pass" for a subset), P1/nits and old debt left for human
judgment, delivery list (files changed, test summary, staged state).
Batch broadcasts into the delivery list; only model changes that
affect current judgment broadcast immediately.

**Tier 3 — stop and wait for confirmation.** Hard block:
- Product/interaction decisions outside the approved plan, or two
  materially different implementations.
- Scope expansion or high-risk change: schema, public API contract,
  core architecture, major dependency upgrade, security/permissions.
- Irreversible or externally effective actions: merge to main, push,
  release, deleting files or unmerged worktrees, external messages,
  production changes.
- Unplanned spend: switching to a paid channel or bulk token burn
  beyond the agreed envelope.
- Repeated failure: same error or P0 unconverged after 2-3 rounds,
  or reviewer/builder deadlock. Hand back control with status and
  two options.
- Workflow or global config changes, unless explicitly ordered.

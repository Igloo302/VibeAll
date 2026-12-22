# Router domain module: ops

Load only when the job is ops (servers, home network, NAS, cloud
nodes, domains, backups). Worker edition: `vibeall-worker-ops`.

- Separate units (never bundle into one): `/ops-check` (`T1` read-only
  drift check), `/ops-backup` (`T2` with minimum usability check:
  exists, non-empty, checksum/readable), `/ops-change` (`T2/T3`).
- Hard rules: small `T2` broadcast defaults to execute immediately
  after notice; rollback triggers only on confirmed real failure
  (not transient timeout/jitter); rollback failure is a hard stop ->
  `stopped:escalated` (no ad-hoc repair retries). Always produce a
  doc write-back draft regardless of outcome.
- `T3` always: deletes, lockout-risk network changes, billing,
  restarts of shared services.
- Report: what changed, how verified, rollback if needed, doc draft.
  Plain language; no raw logs in chat.
- Banned words in chat: dispatch internals, script names. Say:
  I checked it, I backed it up first, here is the result.

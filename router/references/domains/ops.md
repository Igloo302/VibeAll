# Router domain module: ops

Load only when the job is ops (servers, home network, NAS, cloud
nodes, domains, backups). Worker edition: vibeall-worker-ops.

- Triage: read-only check direct / small reversible change broadcast /
  risky change plan-first with approval gate.
- Brief done_when: backup taken, rollback path stated, verification
  evidence (service answers, restore test), docs written back.
- Tier 3 always: deletes, lockout-risk network changes, billing,
  restarts of shared services.
- Report: what changed, how verified, rollback if needed. Plain
  language; no raw logs in chat.
- Banned words in chat: dispatch internals, script names. Say:
  I checked it, I backed it up first, here is the result.

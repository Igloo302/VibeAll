---
name: vibeall-worker-ops
description: VibeAll worker edition for ops. Use when operating servers, home networks, NAS, cloud nodes, domains, backups, or self-hosted services. Read current state first, back up before change, confirm before irreversible actions, verify after, write docs back.
---

# VibeAll Worker Ops

Home network is the entry scene; the discipline covers every machine
you own: router, NAS, home server, cloud node, domain, backup.

## Red lines

1. **Read before change.** Current docs and live state first; never
   operate from memory of how it used to be.
2. **Back up before change.** Config, data, or a snapshot. No backup,
   no change. State the rollback path before starting.
3. **Confirm irreversible actions.** Deletes, restarts of shared
   services, network changes that can lock you out, billing changes:
   stop and ask (Tier 3).
4. **No plaintext credentials.** Secrets live in the vault/keychain,
   never in docs, configs in git, or chat.
5. **Verify after.** A change is done when the service answers, the
   backup restores in a test, or the monitor goes green — not when
   the command exits 0.
6. **Write docs back.** Topology, IPs, versions, and decisions land
   in the ops docs in the same session, or they did not happen.

## Triage

- **Read-only check**: status, logs, inventory. Run directly, report.
- **Small reversible change**: config tweak with backup + rollback.
  Proceed, broadcast result.
- **Risky change**: network, storage, auth, anything that can lock
  you out or lose data. Plan first, approval gate, maintenance window.

## Scripts

- `scripts/backup-check.mjs` — backup freshness and restore-test age
  from a manifest file.
- `scripts/change-log-lint.mjs` — change log entries carry date,
  target, backup, rollback, verification.

Slash commands in `commands/`: `/ops-check` `/ops-change` `/ops-backup`.

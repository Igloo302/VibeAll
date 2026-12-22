---
name: vibeall-worker-ops
description: Use when the user asks about their home network, servers, containers, backups, or why a service is down. Read state first, back up before change, verify after.
---

# VibeAll Worker Ops

Home network is the entry scene; the discipline covers every machine
you own: router, NAS, home server, cloud node, domain, backup.

## Work units (keep check, backup, and change separate)

- **`/ops-check` (`T1`):** pure read-only check and doc-vs-live drift
  comparison. Never makes changes.
- **`/ops-backup` (`T2`):** run backup plus a **minimum usability
  check** (artifact exists, non-empty, checksum valid or archive
  directory readable — never trust an unverified file).
- **`/ops-change` (`T2/T3`):** confirm backup and rollback steps are
  written -> execute -> verify after -> write docs back.

### Hard execution rules

1. **Small-change broadcast default:** for small reversible `T2`
   changes, the default is to **execute immediately after broadcasting
   notice** (or state an explicit silence window — no ambiguous wait).
2. **Rollback stays off the normal path:** trigger rollback only
   after confirming a real failure (rule out transient network jitter
   or a verification timeout first).
3. **Rollback failure = hard stop:** close immediately as
   `stopped:escalated` and hand control to the human. Forbid
   consecutive ad-hoc repair attempts that widen blast radius.
   Regardless of outcome (success, partial failure, or post-rollback),
   always output a doc write-back draft.

## Red lines

1. **Read before change.** Current docs and live state first; never
   operate from memory of how it used to be.
2. **Check capacity before change.** Disk free space on the target,
   image or backup size, quota headroom. A full disk turns a routine
   upgrade into an outage. Run `scripts/disk-check.mjs` or the
   platform equivalent before pulling, restoring, or migrating.
3. **Check online state.** Home machines sleep, hibernate, and go
   offline. Confirm the target is awake, know the wake path
   (Wake-on-LAN, smart plug, physical access), and decide whether it
   should sleep again after the job.
4. **Back up before change.** Config, data, or a snapshot. No backup,
   no change. State the rollback path before starting.
5. **Confirm irreversible actions.** Deletes, restarts of shared
   services, network changes that can lock you out, billing changes:
   stop and ask (Tier 3).
6. **No plaintext credentials.** Secrets live in the vault/keychain,
   never in docs, configs in git, or chat.
7. **Verify after.** A change is done when the service answers, the
   backup restores in a test, or the monitor goes green — not when
   the command exits 0.
8. **Write docs back.** Topology, IPs, versions, and decisions land
   in the ops docs in the same session, or they did not happen. Know
   which copy is the source and how sync resolves conflicts before
   editing a synced doc.

## Triage

- **Read-only check**: status, logs, inventory. Run directly, report.
- **Small reversible change (`T2`)**: config tweak with backup + rollback.
  Broadcast notice, then proceed immediately by default.
- **Risky change (`T3`)**: network, storage, auth, anything that can lock
  you out or lose data. Plan first, approval gate, maintenance window.

Grade impact by who is affected, not only by technical reversibility:
a change that takes the home network, heating, locks, or a family
member's machine down is Tier 3 even when rollback is easy.

## Troubleshooting order

When a service looks down, walk the chain before restarting anything:
service itself, container or process, tunnel or reverse proxy, DNS,
client. A 502 from the edge usually means the tunnel dropped, not
that the service died. Restarting a healthy service destroys evidence
and adds downtime.

## Home-scene specifics

- **Machines sleep.** Power settings, wake timers, and apps that block
  sleep are part of the system. Record the intended power state per
  machine; do not leave a workstation awake forever after a job.
- **Vendor-managed configs.** NAS app stores and appliance firmware
  own some config files. Editing them works until the next vendor
  upgrade overwrites the edit. Keep a backup of the original, record
  the override, and re-check after every vendor upgrade.
- **Pin versions.** Do not chase `latest` on infrastructure. Upgrade
  deliberately, one service at a time, with the changelog read and a
  rollback image or config kept.
- **One weak link.** A single NAS or router carrying DNS, proxy,
  storage, and tunnels is a single point of failure. Name it in the
  docs; do not silently add more duties to it.

## Billing and quota

Ops at home still spends money: cloud egress, credits with expiry
dates, subscription pools, API quotas. Estimate cost before a change
that moves traffic or storage, check usage on a schedule with
thresholds, and report consumption after. Ingress is usually free;
egress is the meter. Credits that expire unused are a decision to
record, not a surprise to discover.

## Scripts

- `scripts/backup-check.mjs` — backup freshness and restore-test age
  from a manifest file.
- `scripts/change-log-lint.mjs` — change log entries carry date,
  target, backup, rollback, verification.
- `scripts/disk-check.mjs` — free-space check from a manifest of
  mounts and minimum free gigabytes; run before upgrades and pulls.

Slash commands in `commands/`: `/ops-check` `/ops-change` `/ops-backup`.

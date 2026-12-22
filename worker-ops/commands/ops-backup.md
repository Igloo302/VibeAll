# /ops-backup — Backup and usability check (`T2`)

1. List backup targets and last successful backup per manifest (`scripts/backup-check.mjs`).
2. Run a **minimum usability check** on every backup: exists, non-empty, checksum valid or archive directory readable, plus scheduled scratch restore test (a file you cannot read is not a backup).
3. Report freshness, usability check result, restore-test age, and gaps.

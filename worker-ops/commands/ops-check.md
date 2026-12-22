# /ops-check — Read-only state check (`T1`)

1. Read ops docs for the target, then live state. Report drift between docs and reality first.
2. Strictly read-only (no backup, change, or restart in this unit). Output: healthy / degraded / down, evidence, suggested next step.

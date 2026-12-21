# /ops-check — Read-only state check

1. Read ops docs for the target, then live state. Report drift
   between docs and reality first.
2. No changes in this command. Output: healthy / degraded / down,
   evidence, suggested next step.

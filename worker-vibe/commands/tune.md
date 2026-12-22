# /tune — Friction log triage & rule evolution (`T1` propose, `T3` apply)

1. Read `notes/friction-log.md` and target `SKILL.md`s; dedupe by `target file + similar friction`. Propose only on **>=3 repeated habits** or **>=1 real incident**; empty/none closes `done`.
2. Inspect actual behavior, not just tags: good habits demote/trim; bad habits skipping red lines are never relaxed (offer script automation or keep + warn); real incidents add 1 dated rule (+ optional `/blindrun` case).
3. Keep line budgets (`Router <= 150` target ~110, `Worker <= 150`), pairing trims when over budget. Output a 1-page numbered diff proposal + watch pool + blocked bad habits, then stop.
4. Only after `T3` human check-off: apply selected diffs + git commit, archive adjudicated lines to `notes/friction-archive.md`. Prioritize rollback if a change logs new friction twice in a row.

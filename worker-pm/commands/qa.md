# /qa — Product walkthrough (`T1` verify, `T2` local checklist, `T3` defect cloud sync, `uat-qa`)

1. Verify the shipped feature independently against the **Ready-for-Dev** acceptance criteria and frozen states (Loading / Empty / Error / boundary).
2. **Defect cloud sync (`T3`):** after human confirmation, use **Sync defect row** in `references/collab-adapter.md`; do not keep a local second board.
3. Any rework caused by a PRD gap becomes one new item on the review checklist in `decisions.md`, so the next blind review catches it.
4. If `context-lint` would fail on `decisions.md`, archive superseded ADRs first (see worker-pm `SKILL.md` bloat guard).

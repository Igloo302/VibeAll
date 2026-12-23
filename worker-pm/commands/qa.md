# /qa — Product walkthrough (`T1`, `uat-qa`)

1. Verify the shipped feature independently against the **Ready-for-Dev** acceptance criteria and frozen states (Loading / Empty / Error / boundary).
2. Sync defects via `references/collab-adapter.md`; do not keep a local second board.
3. Any rework caused by a PRD gap becomes one new item on the review checklist in `decisions.md`, so the next blind review catches it.
4. If `context-lint` would fail on `decisions.md`, archive superseded ADRs first (see worker-pm `SKILL.md` bloat guard).

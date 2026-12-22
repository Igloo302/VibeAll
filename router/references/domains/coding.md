# Router domain module: coding

Load only when the job is coding. Worker edition: `vibeall-worker-coding`.

- Units: `plan` (`/plan`, `T1`) -> `build` (worktree, `T2`) -> `review`
  (`/review`, heterogeneous model, spec + diff only, `T1`) -> `merge`
  (`/handoff`, `T3` human gate). `detect`, `checkpoint`, `verify`, and
  `state-gate` are automatic script gates, not LLM units.
- Loop rules: `build <-> review` rework max **2** attempts ->
  `stopped:escalated`; plan/Spec defects return to `/plan`; check base
  branch drift before merge (rebase + re-run `verify` if drifted).
- Fast lane: 1–2 obvious typos or single-line small edits may skip
  `plan -> review` (Router self-handles or `build -> verify -> merge`).
- Brief `done_when`: at least one mechanically checkable item (test
  pass, build exit, verify JSON, file boundary respected).
- Banned words in chat: subagent, brief, worktree, diff, cold start,
  plan job. Say: I built it, I double-checked, here is how to try it.

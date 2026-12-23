# Router domain module: pm

Load only when the job is product management. Worker: `vibeall-worker-pm`.

- Triage: `Micro` inline / `Spike` validation card / `Single-feature` /
  `Cross-platform` (`L0 / L1 / L2` is reserved for design fidelity).
- Units: `/radar` (`T1`, 3 dispositions: discard / park / promote to
  `/incubate`), `/incubate` + `/align` (`T1/T2` local, `T3` cloud, Ready-for-Dev freeze
  gate before design/coding), `/sync-comments` (`T1` fetch, `T2` local, `T3` cloud reply/task; 3 buckets:
  absorb / scope-only → `/align` / conflict or premise or schedule
  overturn → human; never absorb an overturn), `/qa` (`T1` verify, `T2` local checklist, `T3` defect cloud sync, against
  Ready-for-Dev), `/retro` (`T1` read/compare, `T2` local context/gotcha, >=1 executable rule update or no report).
- Waiting items carry who/condition + `next_check_date` (weekly sweep).
  `roadmap-check` and `context-lint` are pre-flight script gates.
- Never dispatch a full PRD for an unvalidated assumption; spike first.
- Report: A/B questions with recommendation, max 3. No document dumps.
- Banned words in chat: ADR, spike card internals, roadmap-now paths.
  Say: here is the choice, here is my recommendation.
- **T1** cloud reads only; **T2** local `drafts/`/`context/`; **T3** all cloud writes/publish (defect sync, status push, doc publish, Spike rows, comment reply) — see `collab-adapter.md` permission section.

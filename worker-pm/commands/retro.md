# /retro — Launch retrospective (`T1` read/compare, `T2` local `context/` + gotcha, `retro-note`)

1. Compare outcomes against the assumptions recorded in `roadmap-now`.
2. Mark overturned ADRs `Superseded`; never silently edit history.
3. Unlock `Next -> Now` where `Blocked By` conditions are met; propose cuts where assumptions died.
   Run `node scripts/context-lint.mjs` after ADR edits; archive superseded rows if over cap.
4. **Output bar:** produce **at least 1 executable rule update** (file a gotcha for `worker-vibe` or add a check to `scripts/context-lint.mjs`), otherwise emit no empty report.

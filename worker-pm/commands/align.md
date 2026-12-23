# /align — Roadmap reprioritization + Ready-for-Dev freeze (`T1/T2` local, `T3` cloud, `prd-step`)

1. Pull pool, spikes, bugs, dev progress via `references/collab-adapter.md` only (no inline vendor CLI).
2. Enforce `Now <= 3 / Next <= 5`, one-in-one-out, dependency order, spike checks. Flag deadline risk and items stuck > 3 days; mark externally blocked items `waiting` with who/condition + `next_check_date`.
3. Meeting mode: digest minutes into only four change types — decided ADRs, ordering changes, PRD/spec patches, exposed gaps/bugs. Raw transcripts never enter `context/`.
4. **Ready-for-Dev freeze gate:** confirm scope, acceptance criteria, and dependencies are locked before handing off to design/coding. Update `roadmap-now`, `decisions`, and cloud status via `references/collab-adapter.md` after one confirmation (`T3` for cloud status push).
5. **Bloat guard:** run `node scripts/context-lint.mjs`; if `decisions.md` is over cap, archive superseded ADRs to `archive/decisions-YYYY-MM.md` first (see `SKILL.md`). Do not claim done while `context-lint` fails.

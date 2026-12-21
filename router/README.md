# VibeAll Router (v0.1)

**One dispatch layer for personal agents, domain-agnostic.** The router
coordinates; cold-start workers execute; scripts verify. Domain
differences live in references and scripts, loaded on demand — there is
one `vibeall-router`, not one per domain. Worker skills stay split by
domain (`worker/`, later writing/research/...).

**Architecture invariant: token burn sinks into the worker.** Reading
code, writing code, verification scans, and blind review all happen in
the worker layer. The router only triages, writes briefs, dispatches,
runs mechanical receipt checks, and reports in plain language.

If a target project already has the matching worker skill installed,
the router **reuses** its internal review loop and never dispatches a
duplicate review. Only when absent does it dispatch one isolated
read-only review. Provisioning worker skills into projects is designed
but not built; see `docs/design-bar.md`.

## Layout

- `SKILL.md` — dispatch router: triage, star contract, anti-duplication,
  host degradation, session topology, plain-language discipline.
- `references/` — feature playbook (sizing, brief template, fast lane),
  host degradation (L2/L1/L0), human report style (banned words).
- `scripts/` — zero-dependency Node 20+: `dispatch.mjs` (brief
  validation + baseline), `audit-receipt.mjs` (done_when coverage,
  evidence existence, hash freshness), `session-check.mjs` (raw
  continuity signals). JSON on stdout, exit 0/1/2.

## Blind-run criteria (5 metrics)

1. Main session code paste ≤ 15 lines; worker callback ≤ 200 words.
2. Script self-trigger ≥ 4/5; fake-completion interception 100%.
3. Banned-word leaks = 0.
4. Clarification rounds ≤ 2; smoke list ≤ 3 items.
5. Zero-escape rate ≥ 4/5.

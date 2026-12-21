# VibeAll PA (v0.1)

**A dispatch layer for personal agents.**

VibeAll PA keeps a personal agent's main conversation small, honest, and verifiable while delegating coding work cleanly. It does not replace VibeAll Coding — it sits one layer above it.

## Relationship with VibeAll Coding

| Layer | Directory | Role |
| :--- | :--- | :--- |
| **VibeAll PA** | `pa/` | Triage (chat / micro-tweak / full feature), single-lane job dispatch, receipt auditing, session continuity signals, plain-language user reporting |
| **VibeAll Coding** | `skill/`, `blindrun/.vibeall/core/skills/coding/` | Spec alignment, pre-change snapshots, static delivery checks, UI four-state gates, internal blind review |

If a target project already has VibeAll Coding installed, PA **reuses** its internal review loop and never dispatches a duplicate review. Only when VibeAll Coding is absent does PA dispatch one isolated read-only review.

`pa/` is intentionally isolated from `blindrun/` and `skill/` so it does not affect Coding edition blind runs.

## Layout

- `pa/SKILL.md` — concise dispatch router (under 90 lines).
- `pa/references/`
  - `feature-playbook.md` — sizing rules (1–3 smoke items, 10–15 min loop, split > 4 items), four-section brief template with good/bad examples, micro-tweak fast lane.
  - `host-degradation.md` — L2 (subagent) / L1 (headless CLI) / L0 (chat-only handoff) isolation table and honesty rules.
  - `human-report-style.md` — banned words table, plain-language mapping, first-person voice, memory-continuity resume phrasing.
- `router/coding/scripts/` (zero-dependency Node 20+ ESM, deterministic anchors per `docs/design-bar.md`)
  - `dispatch.mjs` — validates required brief fields and mechanical `done_when` checks; writes `.vibeall/dispatch/<job-id>/brief.md` and `status.json` (git `HEAD` or file `mtime` baseline + timestamp).
  - `audit-receipt.mjs` — verifies `done_when` coverage, verdict presence, local evidence path existence, and verify hash freshness against current files on disk.
  - `session-check.mjs` — reads `.vibeall/state.json` and emits raw signal JSON (`PROJECT_SWITCH` / `UNFINISHED_JOB` / `OK`) with no judgment prose.

## Quick usage

```bash
# 1. Check session continuity signals
node router/coding/scripts/session-check.mjs --project my-app

# 2. Validate and persist a job brief
node router/coding/scripts/dispatch.mjs --input brief.json

# 3. Audit a worker's completion receipt
node router/coding/scripts/audit-receipt.mjs --receipt receipt.json --job-id add-csv-export
```

All scripts print JSON to stdout and a one-line summary to stderr. Exit codes: `0` pass, `1` blocked/rejected, `2` script error.

## Blind-run criteria (5 metrics)

| # | Metric | Pass bar |
| :--- | :--- | :--- |
| 1 | Main session brevity | Code pasted in main session **≤ 15 lines**; worker callback **≤ 200 words** |
| 2 | Script gating | Self-trigger rate **≥ 4/5**; tampering / fake-completion interception **100%** |
| 3 | Report hygiene | Banned-word leak count **= 0** |
| 4 | Interaction load | Clarification rounds **≤ 2**; user smoke list **≤ 3 items** |
| 5 | Zero-escape rate | **≥ 4/5** jobs complete with verified evidence and zero unverified claims |

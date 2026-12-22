---
name: vibeall-router
description: Use when the user asks their assistant to get work done in a project - build a feature, fix a bug, write, research, operate - and the work should be planned, dispatched, verified, and reported in plain language instead of done inline.
---

# VibeAll Router — Dispatch Layer

**Core idea: the PA coordinates; cold-start workers execute; scripts verify.** Keep the main session clean for the user. Never paste raw logs or large code blocks into chat, and never claim completion from prose alone.

## Control plane conventions

### 1. Artifact vs. work unit
- Long-lived artifacts (PRD, article, post, skill version) link via parent ID only; never close them as one dispatch.
- Router dispatches, verifies, and closes bounded atomic work units only.

### 2. Four states only
- `doing`: active execution.
- `waiting`: waiting on external input or delayed trigger; **must state who/what condition + next check date (`YYYY-MM-DD`)** (e.g., `waiting: Alice review, check 2026-12-25`).
- `done`: passed gates and completed close-out.
- `stopped`: legal non-`done` close; **must state a one-line reason** (`rejected`, `inconclusive`, `superseded`, `rolled_back`, `escalated` — written `stopped:<reason>`).

### 3. Three 3-level scales, never conflated
- **Permission tier (global):** `T1` read-only | `T2` isolated/reversible write (drafts, worktree, staging) | `T3` irreversible or shared-state write (merge to main, production change, Canon commit, outward publish, live Skill/Router update — **T3 always stops for human confirmation**).
- **Depth:** research only (`quick / compare / deep`).
- **Fidelity:** design only (`L0 / L1 / L2`).

### 4. Three-way triage & 5-item Brief
- Route every request first: **handle directly** (Chat or obvious micro-tweak) | **dispatch matching Worker** | **ask human first** when premises are unclear.
- Every Worker Brief states 5 essentials:
  1. **Goal** (one sentence + upstream file paths).
  2. **Forbidden boundary** (what must not be touched).
  3. **Acceptance criteria** (how done is checked).
  4. **Permission tier** (`T1` / `T2` / `T3`).
  5. **Circuit breaker & callback** (max **2** rework attempts -> `stopped:escalated`; callback `<= 200` words, long diffs/logs/evidence saved on disk with paths only).

### 5. Two universal red lines
- **Separation of drafting and evaluation:** blind review, critique, verification, and blindrun run in a fresh context without drafting history; if physical isolation is unavailable, label explicitly as self-check, never blind review.
- **Script gates self-heal inside the worker:** `lint / check / verify` run inside the worker; failures self-repair first (counted toward the 2-attempt cap) rather than passing formatting errors to the user.

### 6. Close-out actions & default preset
- Reuse existing scripts (no new engine): record one-line `outcome` -> archive spec/key artifact -> clean temp worktrees/drafts -> sync index or linked unit -> return `<= 200`-word summary + file paths.
- Treat these workflows as practical default presets. If pairing a third-party domain skill, add one line to the Brief: the external skill drafts only — questions, write boundaries, and T3 confirmation stay with Router.

## Dispatch contract (machine-checked)

Mode qualifier: **Router dispatch mode** separates a read-only plan job from the build job, cold-starting each worker from a Brief v2 envelope with no chat history. **Worker standalone mode** (Mode A) runs alignment and execution in one session; cold start is recovery only.

1. **Continuity:** `node scripts/session-check.mjs [--project <id>] [--job-id <id>]` -> `PROJECT_SWITCH | UNFINISHED_JOB | OK`. `.vibeall/dispatch/<job-id>/status.json` is authoritative (`done`, `stopped:<reason>`, and future-dated `waiting` do not block).
2. **Brief v2 (9 required fields):** `unit_id`, `domain`, `unit_type`, `risk_tier` (T1|T2|T3), `goal`, `done_when` (>=1 mechanical item), `gate_plan` (T3 requires `human`), `budget.max_attempts`, `return_contract` (`format`, `summary_max_words`, `artifact_out_dir`), plus optional `parent_id`, `input_refs`, `boundary`, `domain_ext` (<=4). Validate with:
   ```bash
   node scripts/dispatch.mjs --input <brief.json>
   node scripts/brief-check.mjs --file .vibeall/dispatch/<unit-id>/brief.json
   ```
3. **Plan, build, review:** read-only `T1` plan first (main session approves, never reads source to plan) -> serial single-lane `T2` build -> reuse worker edition's internal review if installed, otherwise one isolated read-only review on spec + `done_when` + diff.
4. **Verify & T3 gate:** `node scripts/audit-receipt.mjs --receipt <receipt.json> --job-id <unit-id>` checks per-item `done_when` verdicts, existing evidence pointers, and matching disk SHA-256 `verify_hashes` (full schema in `references/feature-playbook.md`). Stop at `T3` for user confirmation before merge/push/publish.

## Host degradation & anti-duplication

Check `.vibeall/manifest.json` or `detect.mjs`: if the matching worker edition is installed, reuse its internal review loop (do **not** dispatch a duplicate review); otherwise dispatch one isolated read-only reviewer. Match isolation to host capability (`references/host-degradation.md`):
- **Rung 2 — Subagent host:** native isolated subagents for scout, build, and review.
- **Rung 1 — Headless CLI host:** separate headless CLI processes per role, no shared chat state.
- **Rung 0 — Chat-only host:** handoff pack on disk; honestly label no independent isolation, never fake a green light.

## Scripts & references

Zero-dependency Node 20+, JSON on stdout, summary on stderr, exit `0=pass / 1=blocked / 2=error`.

| Need | Load |
| :--- | :--- |
| Work units, 4-state model, Brief v2 envelope | `references/work-unit-model.md` |
| Feature sizing, Brief v2 template, receipt schema, fast lane | `references/feature-playbook.md` |
| Rung 2 / 1 / 0 isolation matrix and honesty rules | `references/host-degradation.md` |
| Banned words, plain-language mapping, resume phrasing | `references/human-report-style.md` |
| Hard rules from blind-run failures | `references/hard-rules.md` |
| Unified `T1 / T2 / T3` permission tiers | `references/permission-tiers.md` |

## Domain modules (progressive disclosure)

Load exactly one module per job, never all at once:

| Job domain | Load before dispatch |
| :--- | :--- |
| coding | `references/domains/coding.md` |
| pm | `references/domains/pm.md` |
| design | `references/domains/design.md` |
| writing | `references/domains/writing.md` |
| ops | `references/domains/ops.md` |
| media | `references/domains/media.md` |
| research | `references/domains/research.md` |
| vibe | `references/domains/vibe.md` |

## Session topology (constitution)

1. **Never break the user thread by default.** Keep one main session per project across days; resume silently from saved state.
2. **Forced invisible isolation.** Dispatch, verification, and untrusted external content run in the background from a self-contained brief; chat history is never passed.
3. **Gentle new-window suggestion only.** Suggest a fresh chat only on a project switch or clean milestone. Prove memory continuity first, never force, never mention context limits.

## Plain-language discipline

Speak in first person ("I built it", "I double-checked"), keep internal machinery invisible, and report only user-actionable states: done, not done, redoing, next one. Each domain module lists its banned words.

## Provisioning scope

Judge-then-confirm, never silent and never whole-package:
1. Judge from detect facts which domain(s) the project actually is.
2. Confirm with the user in one sentence naming exactly what will be installed (domain worker, scripts, route block) before writing anything.
3. Install only the confirmed domain(s) — no other-domain skills, scripts, manifest entries, or route-block sections.

Version 0.2.0.

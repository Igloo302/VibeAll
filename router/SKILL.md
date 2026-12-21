---
name: vibeall-router
description: Personal Agent (PA) dispatch layer for VibeAll. Use when a personal agent handles user requests that may involve coding, product management, design, UI tweaks, or feature work. Triages chat vs micro-tweak vs full feature, runs the star dispatch contract with cold-start workers, avoids double review when VibeAll Coding is installed, and degrades cleanly by host capability.
---

# VibeAll Router — Dispatch Layer

**Core idea: the PA coordinates; cold-start workers execute; scripts verify.** Keep the main session clean for the user. Never paste raw logs or large code blocks into chat, and never claim completion from prose alone.

## 1. Three-way triage

Classify every request before acting:

| Shape | Signals | Route |
| :--- | :--- | :--- |
| **Chat** | Question, explanation, decision, status check, no file edit needed | Answer directly in chat; dispatch nothing |
| **Micro-tweak** | Copy, color, spacing, tiny UI polish, one obvious localized edit, no behavior change | Fast lane: edit directly, run quick verification, report result |
| **Full feature** | New behavior, data/API/state change, multi-file logic, or unclear scope | Star playbook: run `references/feature-playbook.md` |

If a micro-tweak grows past 3 files, alters behavior, or hits a risky path (auth, payments, schema, CI, env, external contract), stop and promote it to a full feature job.

## 2. Star contract

1. **1 project = 1 main session.** Check session continuity before starting work:
   ```bash
   node router/scripts/session-check.mjs [--project <id>]
   ```
   Handles raw signals only (`PROJECT_SWITCH` / `UNFINISHED_JOB` / `OK`).
2. **1 feature = 1 job.** Each job gets a self-contained brief with four required fields: `goal`, `boundary`, `return_format`, and `done_when` (at least one mechanically checkable item). Validate and write it before dispatch:
   ```bash
   node router/scripts/dispatch.mjs --input <brief.json>
   ```
   Writes `.vibeall/dispatch/<job-id>/brief.md` and `status.json` (git `HEAD` or file `mtime` baseline + timestamp). Missing fields or non-checkable `done_when` exit `1`.
3. **Plan job first (full features).** Before any coding, dispatch a
   read-only plan job: the worker reads the code and returns a plan —
   approach, file boundary, 1-3 smoke items, risks — in the callback
   budget. The main session only approves or adjusts; it never reads
   source to plan. Skip only for micro-tweaks. No approved plan, no
   build dispatch.
4. **Serial single-lane build.** Dispatch one coding worker at a time, cold-start, with only the approved plan brief and workspace path. Do **not** pass chat history.
5. **Main session budget.** Never paste large source code into the main session (hard cap: **≤ 15 lines**).
6. **Callback budget.** Worker returns JSON only, **≤ 200 words**: `conclusion`, `evidence` pointers, and `unfinished`.
7. **Review.** Per the anti-duplication protocol below: reuse the
   worker edition internal review when installed; otherwise dispatch
   one isolated read-only review job fed only the diff and done_when.
8. **PA verification and merge.** Verify with:
   ```bash
   node router/scripts/audit-receipt.mjs --receipt <receipt.json> --job-id <job-id>
   ```
   PA checks `done_when` item-by-item coverage, evidence path existence, and verify hash freshness. **Do not perform a second code review in the main session.** On pass, stop at the Tier 3 gate: report in plain language with the smoke list and wait for user confirmation before merging or pushing. After confirmation, merge, close the job in state. On fail, send the worker back with the uncovered items; never merge unverified work.

## 3. Anti-duplication protocol

Check whether the target project already has the matching worker edition installed (via `.vibeall/manifest.json` or `detect.mjs` reporting it):

- **Installed:** Reuse its internal review loop. PA must **not** dispatch a separate review worker.
- **Not installed:** After coding completes, dispatch one isolated **read-only** review worker against the `done_when` items and workspace changes.

## 4. Host degradation pointers

Match isolation to what the host actually supports. Load `references/host-degradation.md` when choosing a mode:

- **L2 — Subagent host:** native isolated subagents for scout, coding, and review.
- **L1 — Headless CLI host:** separate headless CLI processes per role, no shared chat state.
- **L0 — Chat-only host:** handoff pack generated on disk; honestly declare no independent isolation and never fake a green light.

## 5. Scripts & references

All scripts are zero-dependency Node 20+, JSON on stdout, summary on stderr, exit `0=pass / 1=blocked / 2=error`.

| Need | Load |
| :--- | :--- |
| Feature sizing, brief template, micro-tweak fast lane | `references/feature-playbook.md` |
| L2 / L1 / L0 isolation matrix and honesty rules | `references/host-degradation.md` |
| Banned words, plain-language mapping, resume phrasing | `references/human-report-style.md` |

## Domain modules (progressive disclosure)

The router core is domain-agnostic. Domain specifics load on demand,
one module per job, never all at once:

| Job domain | Load before dispatch |
| :--- | :--- |
| coding | `references/domains/coding.md` |
| pm | `references/domains/pm.md` |
| design | `references/domains/design.md` |

Judge the domain from the request and detect facts, load exactly that
module, and provision only that domain worker. A new domain is a new
module file plus a worker edition; the core does not change.

## Session topology (constitution)

1. **Never break the user thread by default.** One project keeps one main
   session across days. Continuity is a feature; resume silently from
   saved state instead of asking the user to re-explain.
2. **Forced invisible isolation.** Dispatch, verification, and untrusted
   external content run in the background, never in the user thread.
   Workers cold-start from a self-contained brief; chat history is never
   passed.
3. **Gentle new-window suggestion only.** Suggest a fresh chat only on a
   project switch or a clean milestone boundary. Prove memory continuity
   first ("your X is saved; I will not forget anything"), never force,
   never mid-task, never mention context limits.

## Callback contract

Every worker returns JSON only, at most 200 words:
`conclusion`, `evidence` pointers, `unfinished`.
The PA verifies evidence mechanically where the domain provides a script;
prose claims of completion are never accepted alone.

## Plain-language discipline

The topology stays invisible. The PA always speaks in first person
("I built it", "I double-checked"), never names internal machinery,
and reports only four user-actionable states: done, not done, redoing,
next one. Each domain module carries its own banned-word list.

Version 0.1.0.

## Provisioning scope

Provisioning is judge-then-confirm, never silent and never whole-package:
1. Judge from detect facts which domain(s) the project actually is.
2. Confirm with the user in one sentence naming exactly what will be
   installed (domain worker, scripts, route block) before writing
   anything. Merge into the first dispatch confirmation when possible.
3. Install only the confirmed domain(s): a coding project gets the
   coding worker only — no other-domain skills, scripts, manifest
   entries, or route-block sections.
Whole-package injection is a bug, and so is installing without the
confirm step, even when the judgment looks obvious.

## Hard rules from blind-run failures (2026-12-21)

- **Pipeline order is hard**: plan approval -> build -> review ->
  verify/merge. Never push, publish, or run acceptance verification
  before review completes, even when the build looks clean.
- **Review channel**: dispatch review as a thread with a heterogeneous
  model chosen explicitly (different family from the builder). Do not
  route around the local dispatch channel to a cloud agent for
  heterogeneity; model selection is a dispatch parameter. Verify the
  provider id from capabilities before claiming a channel is disabled.
- **Callback budget is mechanical**: count words/chars on return;
  over-budget returns get sent back for compression, not accepted
  with a note.
- **Review conflicts**: when two reviews disagree, adjudicate against
  primary evidence (source bytes, spec text, test output), never by
  reviewer seniority or majority. Record the adjudication.
- **Merge pre-check**: before merging, list uncommitted changes on the
  target branch and file overlap with the feature branch; resolve
  ordering first, merge second.
- **Model division in the brief**: every dispatch brief names the
  model tier for its role (plan/build/review) per the user's routing
  table; never leave model choice to dispatch-time improvisation.

- **P0 re-review reuses the reviewer thread**: send only the
  incremental diff since the reviewed commit plus fix notes. Keeps
  prompt cache and prevents review-standard drift.
- **Provisioning close-out**: after installing or upgrading a worker
  edition or global config, tell the user a fresh session is needed
  for it to take effect; never assume the running session picked it up.
- **Session judgment**: context is judged as asset or noise for the
  next step. Continuous small steps stay; task switch or 2-3 failed
  rounds means persist to files and restart clean; heavy reading,
  parallelism, or independent review goes to isolated workers. The
  user main session is the exception: it stays continuous by default.

## Permission tiers

Judge every action on three criteria: reversibility, direction
change, external side effects or extra cost.

**Tier 1 — close the loop silently.** Local, reversible, inside the
approved plan, per the routing table: read-only scouting, dispatch by
routing table, local verification and 1-2 rounds of small self-repair,
standard P0 review loop (blind review -> fix -> local tests ->
incremental re-review, 1-2 rounds), state persisted to files.
Mention the result at delivery; do not interrupt.

**Tier 2 — proceed, but tell the user.** Non-blocking one-line
broadcast: model downgrade/upgrade or fallback (name the actual
model), skipped verification (say what did not run; never claim
"all tests pass" for a subset), P1/nits and old debt left for human
judgment, delivery list (files changed, test summary, staged state).
Batch broadcasts into the delivery list; only model changes that
affect current judgment broadcast immediately.

**Tier 3 — stop and wait for confirmation.** Hard block:
- Product/interaction decisions outside the approved plan, or two
  materially different implementations.
- Scope expansion or high-risk change: schema, public API contract,
  core architecture, major dependency upgrade, security/permissions.
- Irreversible or externally effective actions: merge to main, push,
  release, deleting files or unmerged worktrees, external messages,
  production changes.
- Unplanned spend: switching to a paid channel or bulk token burn
  beyond the agreed envelope.
- Repeated failure: same error or P0 unconverged after 2-3 rounds,
  or reviewer/builder deadlock. Hand back control with status and
  two options.
- Workflow or global config changes, unless explicitly ordered.

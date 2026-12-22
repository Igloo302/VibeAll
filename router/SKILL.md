---
name: vibeall-router
description: Use when the user asks their assistant to get work done in a project - build a feature, fix a bug, write, research, operate - and the work should be planned, dispatched, verified, and reported in plain language instead of done inline.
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

## 2. Star contract (dispatch mode)

These steps describe **router dispatch mode** (PA + cold-start workers).
In **standalone mode** (worker used alone in a coding tool) planning and
build share one session; cold start is recovery only — see
`worker/references/standalone-flow.md` and the mode qualifiers in §2.1.

### 2.1 Mode qualifiers

| Mode | Plan / build | Cold start |
| :--- | :--- | :--- |
| **Router dispatch mode** (this skill) | Plan and build are **separate Brief v2 jobs**. Plan job is read-only; build starts only after approval. | Normal path: every dispatched worker cold-starts from its brief; chat history is never passed. |
| **Worker standalone mode** (`worker/SKILL.md` Mode A) | One alignment turn writes a one-page Spec; execution continues in the **same session**. | **Recovery only**: context exhaustion or a fired circuit breaker. |

The split is a dispatch-mode discipline, not a requirement on standalone users.

### 2.2 Dispatch steps

1. **1 project = 1 main session.** Check session continuity before starting work:
   ```bash
   node scripts/session-check.mjs [--project <id>] [--job-id <id>]
   ```
   Handles raw signals only (`PROJECT_SWITCH` / `UNFINISHED_JOB` / `OK`).
   `.vibeall/dispatch/<job-id>/status.json` is authoritative for that job;
   `done | rejected | inconclusive | superseded | rolled_back | escalated`
   are all legal terminal states and never emit `UNFINISHED_JOB`.
2. **1 feature = 1 job, Brief v2 single format.** Every job gets a
   self-contained brief with the 9 required fields from
   `references/work-unit-model.md`: `unit_id`, `domain`, `unit_type`,
   `risk_tier`, `goal`, `done_when` (at least one mechanically checkable
   item), `gate_plan`, `budget` (`max_attempts`), `return_contract`
   (`format`, `summary_max_words`, `artifact_out_dir`), plus core context
   `parent_id`, `input_refs`, `boundary` (`allowed_writes`/`forbidden`),
   and optional `domain_ext` (≤ 4 fields). Validate and write it before dispatch:
   ```bash
   node scripts/dispatch.mjs --input <brief.json>
   node scripts/brief-check.mjs --file .vibeall/dispatch/<unit-id>/brief.json
   ```
   Writes `brief.json`, `brief.md`, and `status.json` (git `HEAD` or file
   `mtime` baseline + timestamp) under `.vibeall/dispatch/<unit-id>/`.
   Missing required fields, invalid `risk_tier`/`budget`, T3 without a
   `human` gate, or non-checkable `done_when` exit `1`.
3. **Plan job first (dispatch mode, full features).** Before any coding,
   dispatch a read-only plan job (`unit_type: "Producer"`, `risk_tier: "T1"`):
   the worker reads the code and returns a plan — approach, file boundary,
   1-3 smoke items, risks — in the callback budget. The main session only
   approves or adjusts; it never reads source to plan. Skip only for
   micro-tweaks. No approved plan, no build dispatch.
4. **Serial single-lane build (dispatch mode).** Dispatch one coding
   worker at a time, cold-start, with only the approved plan brief and
   workspace path. Do **not** pass chat history.
5. **Main session budget.** Never paste large source code into the main session (hard cap: **≤ 15 lines**).
6. **Callback budget (control plane).** Worker returns JSON only, **≤ `return_contract.summary_max_words`** (default 200): `status`, `artifact_ref`, `receipt_ref`, `gate_needed`, `next_owner`. Full evidence lands in `artifact_out_dir`, referenced by URI.
7. **Review.** Per the anti-duplication protocol below: reuse the
   worker edition internal review when installed; otherwise dispatch
   one isolated read-only review job fed only the diff and done_when.
8. **PA verification and merge.** Verify with:
   ```bash
   node scripts/audit-receipt.mjs --receipt <receipt.json> --job-id <unit-id>
   ```
   PA checks `done_when` item-by-item coverage, evidence path existence, and verify hash freshness. **Do not perform a second code review in the main session.** On pass, stop at the Tier 3 gate: report in plain language with the smoke list and wait for user confirmation before merging or pushing. After confirmation, merge, close the job in state. On fail, send the worker back with the uncovered items; never merge unverified work.

### 2.3 Receipt format (data plane)

`audit-receipt.mjs` requires a JSON receipt with **per-item verdicts** and
**`verify_hashes`** proving freshness against bytes on disk:

```json
{
  "job_id": "add-csv-export",
  "done_when": [
    {
      "id": "DW-2",
      "verdict": "pass",
      "evidence": [
        "src/invoices/export.test.ts:42",
        { "path": ".vibeall/dispatch/add-csv-export/artifacts/test.log", "sha256": "<64-char sha256 hex>" }
      ]
    }
  ],
  "verify_hashes": {
    "src/invoices/export.ts": "<64-char sha256 hex>",
    ".vibeall/dispatch/add-csv-export/artifacts/test.log": "<64-char sha256 hex>"
  }
}
```

Rules: `verdict` is `pass | fail | blocked | skipped` (every expected
`done_when` id must appear and be `pass`); each item carries ≥ 1 evidence
pointer whose target file exists (`:line` / `#Lline` optional, line must
be in range); `verify_hashes` maps repo-relative paths to SHA-256 hex
digests (at least one hash required, `sha256:` prefix optional) and must
match current files on disk. `items`/`results`, `expected_done_when`,
`file_hashes`/`hashes`, and `verify_receipt` are accepted aliases; the
shape above is canonical. A receipt never carries raw logs in chat.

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
| Work units, legal terminal states, Brief v2 envelope | `references/work-unit-model.md` |
| Feature sizing, brief template, micro-tweak fast lane | `references/feature-playbook.md` |
| L2 / L1 / L0 isolation matrix and honesty rules | `references/host-degradation.md` |
| Banned words, plain-language mapping, resume phrasing | `references/human-report-style.md` |
| Before dispatch, review, or merge: hard rules from blind-run failures | `references/hard-rules.md` |
| Before writing files, spending, or merging: permission tiers | `references/permission-tiers.md` |

## Domain modules (progressive disclosure)

The router core is domain-agnostic. Domain specifics load on demand,
one module per job, never all at once:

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

## Permission tiers (summary)

Tier 1 close silently (local, reversible, in-plan). Tier 2 proceed
but broadcast (model change, skipped verification, P1 left). Tier 3
stop and ask (direction change, irreversible/external, unplanned
spend, 2-3 failed rounds, global config). Full text:
`references/permission-tiers.md`. Hard rules: `references/hard-rules.md`.

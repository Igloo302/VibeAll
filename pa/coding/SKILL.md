---
name: vibeall-pa-coding
description: Personal Agent (PA) dispatch layer for VibeAll. Use when a personal agent handles user requests that may involve coding, UI tweaks, or feature work. Triages chat vs micro-tweak vs full feature, runs the star dispatch contract with cold-start workers, avoids double review when VibeAll Coding is installed, and degrades cleanly by host capability.
---

# VibeAll PA Coding — Dispatch Module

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
   node pa/coding/scripts/session-check.mjs [--project <id>]
   ```
   Handles raw signals only (`PROJECT_SWITCH` / `UNFINISHED_JOB` / `OK`).
2. **1 feature = 1 job.** Each job gets a self-contained brief with four required fields: `goal`, `boundary`, `return_format`, and `done_when` (at least one mechanically checkable item). Validate and write it before dispatch:
   ```bash
   node pa/coding/scripts/dispatch.mjs --input <brief.json>
   ```
   Writes `.vibeall/dispatch/<job-id>/brief.md` and `status.json` (git `HEAD` or file `mtime` baseline + timestamp). Missing fields or non-checkable `done_when` exit `1`.
3. **Serial single-lane coding.** Dispatch one coding worker at a time, cold-start, with only the brief and workspace path. Do **not** pass chat history.
4. **Main session budget.** Never paste large source code into the main session (hard cap: **≤ 15 lines**).
5. **Callback budget.** Worker returns JSON only, **≤ 200 words**: `conclusion`, `evidence` pointers, and `unfinished`.
6. **PA verification.** Verify with:
   ```bash
   node pa/coding/scripts/audit-receipt.mjs --receipt <receipt.json> --job-id <job-id>
   ```
   PA checks `done_when` item-by-item coverage, evidence path existence, and verify hash freshness. **Do not perform a second code review in the main session.**

## 3. Anti-duplication protocol

Check whether the target project already has VibeAll Coding installed (e.g., `.vibeall/core/skills/coding/SKILL.md` or `detect.mjs` reporting VibeAll Coding):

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

Inherits pa/core/ (session topology, callback contract, plain-language discipline). Version 0.1.0.

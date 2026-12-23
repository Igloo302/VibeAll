# Dispatch contract (machine-checked)

Load when routing a job in **Router dispatch mode**. **Worker standalone (Mode A)** closes on Spec acceptance + `verify` on the diff + isolated blind review (`worker/references/standalone-flow.md`) — it does **not** require `receipt.json` or `audit-receipt.mjs` unless this session is handing results back to Router dispatch.

Mode qualifier: **Router dispatch mode** separates a read-only plan job from the build job, cold-starting each worker from a Brief v2 envelope with no chat history; **machine-checked** `receipt.json` + `audit-receipt.mjs` are mandatory before marking a dispatched unit `done`. **Worker standalone mode** (Mode A) runs alignment and execution in one session; cold start is recovery only.

1. **Continuity:** `node scripts/session-check.mjs [--project <id>] [--job-id <id>]` -> `PROJECT_SWITCH | UNFINISHED_JOB | OK`. `.vibeall/dispatch/<job-id>/status.json` is authoritative (`done`, `stopped:<reason>`, and future-dated `waiting` do not block).
2. **Brief v2 (9 required fields):** `unit_id`, `domain`, `unit_type`, `risk_tier` (T1|T2|T3), `goal`, `done_when` (>=1 mechanical item), `gate_plan` (T3 requires `human`), `budget.max_attempts`, `return_contract` (`format`, `summary_max_words`, `artifact_out_dir`), plus optional `parent_id`, `input_refs`, `boundary`, `domain_ext` (<=4). Validate with:
   ```bash
   node scripts/dispatch.mjs --input <brief.json>
   node scripts/brief-check.mjs --file .vibeall/dispatch/<unit-id>/brief.json
   ```
3. **Plan, build, review:** read-only `T1` plan first (main session approves, never reads source to plan) -> serial single-lane `T2` build -> reuse worker edition's internal review if installed, otherwise one isolated read-only review on spec + `done_when` + diff.
4. **Verify & T3 gate:** `node scripts/audit-receipt.mjs --receipt <receipt.json> --job-id <unit-id>` checks per-item `done_when` verdicts, existing evidence pointers, and matching disk SHA-256 `verify_hashes` (full schema in `feature-playbook.md`). Stop at `T3` for user confirmation before merge/push/publish.

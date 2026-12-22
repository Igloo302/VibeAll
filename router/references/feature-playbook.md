# Feature Playbook

Reference for full-feature jobs and micro-tweak fast-lane rules. Load when triage routes work beyond chat.

## 1. Feature granularity ruler

Size every job before writing its brief:

- **Smoke items:** 1–3 plain-language checks the user can run afterward.
- **Worker loop:** target a single cold-start worker finishing in **10–15 minutes** (router dispatch mode).
- **Hard split rule:** if a job has **more than 4 `done_when` acceptance items**, you must split it into smaller sequential jobs before dispatching. Never bundle two unrelated features into one job.

If a feature cannot be verified mechanically on at least one item, define the observable check (command output, exit code, HTTP status, file/key existence, or hash) before dispatch.

## 2. Brief template (Brief v2, single format)

Every dispatched job uses the **Brief v2 envelope** from `work-unit-model.md`: 9 required machine-checkable fields (`unit_id`, `domain`, `unit_type`, `risk_tier`, `goal`, `done_when`, `gate_plan`, `budget`, `return_contract`) plus optional core context (`parent_id`, `input_refs`, `boundary` with `allowed_writes`/`forbidden`, and `domain_ext` capped at 4 fields). There is no four-section format.

```json
{
  "unit_id": "add-csv-export",
  "parent_id": "invoices-feature",
  "domain": "coding",
  "unit_type": "Producer",
  "risk_tier": "T2",
  "goal": "Add CSV export for the filtered invoices table.",
  "input_refs": ["src/invoices/table.ts"],
  "boundary": {
    "allowed_writes": ["src/invoices/export.ts", "src/invoices/export.test.ts"],
    "forbidden": ["database schema", "auth middleware", "unrelated UI screens"]
  },
  "done_when": [
    "Export button triggers a UTF-8 CSV download with header row and filtered rows only.",
    "Run `npm test -- src/invoices/export.test.ts` and exit 0.",
    "Run `node -e \"import('./src/invoices/export.ts')\"` or build check exits 0 with no new errors."
  ],
  "gate_plan": ["script:npm test", "eval:blind review"],
  "budget": { "max_attempts": 2 },
  "return_contract": {
    "format": "JSON <= 200 words: { status, artifact_ref, receipt_ref, gate_needed, next_owner }",
    "summary_max_words": 200,
    "artifact_out_dir": ".vibeall/dispatch/add-csv-export/artifacts"
  }
}
```

Validate and persist it with:

```bash
node scripts/dispatch.mjs --input <brief.json>
node scripts/brief-check.mjs --file .vibeall/dispatch/<unit-id>/brief.json
```

`dispatch.mjs` writes `brief.json` (Brief v2 envelope), `brief.md` (readable view), and `status.json` (git `HEAD` or file `mtime` baseline + timestamp) under `.vibeall/dispatch/<unit-id>/`. Missing required fields, `risk_tier` outside T1|T2|T3, `budget.max_attempts < 1`, T3 without a `human` gate in `gate_plan`, or a `done_when` with no mechanically checkable item exit `1`.

### Good vs bad examples

| Field | Positive example | Negative example (reject) |
| :--- | :--- | :--- |
| `unit_id` | `"add-csv-export"` | missing or `"../escape"` |
| `domain` / `unit_type` | `"coding"` / `"Producer"` | omitted |
| `risk_tier` | `"T2"` (isolated reversible write), `"T3"` + `human` gate | `"T4"` or `T3` with no human gate |
| `goal` | "Add rate-limit retry (max 3 attempts, exponential backoff) to `fetchWeather`." | "Improve API reliability." |
| `boundary` | `{"allowed_writes": ["src/api/weather.ts"], "forbidden": ["new dependencies"]}` | "Make whatever changes are needed." |
| `done_when` | "Run `node --test tests/weather.test.ts` -> exit 0; HTTP 429 retries at most 3 times and returns typed error on 4th failure." | "Looks good and feels resilient." |
| `gate_plan` / `budget` | `["script:node --test"]`, `{"max_attempts": 2}` | omitted or `max_attempts: 0` |
| `return_contract` | `{"format": "JSON <= 200 words", "summary_max_words": 200, "artifact_out_dir": ".vibeall/dispatch/<unit-id>/artifacts"}` | "Summarize what you did." |

### Common rejection reasons

- Missing any of the 9 required Brief v2 fields (or `return_contract.format` / `budget.max_attempts`).
- Empty strings or empty `done_when` array; `domain_ext` over 4 fields.
- Every `done_when` item is subjective prose with no mechanically checkable condition (no command, exit code, status code, file/pattern check, or explicit `check` field).
- T3 brief with no `human` gate in `gate_plan`.
- More than 4 acceptance items in one job — split first.

## 3. Micro-tweak fast lane

Use the fast lane only when **all** of these hold:

- Copy, color, spacing, font size, icon swap, or a single obvious localized fix.
- No change to behavior, data flow, API contract, auth, payments, schema, CI, or environment variables.
- Expected touch is at most 1–3 files.

### Fast-lane procedure

1. Edit directly — do not create a Brief v2 job or cold-start dispatch.
2. Run the quickest relevant check (syntax, lint, targeted test, or visual check).
3. Verify you stayed inside the boundary (≤ 3 files, no risky paths).
4. Report the outcome in plain language (see `human-report-style.md`).

### Immediate escalation trigger

Stop and promote to a full feature job if any of these happen during a micro-tweak:

- More than 3 files need changes.
- A quick edit unexpectedly affects behavior or state logic.
- A second unrelated issue appears.
- The first check fails twice on the same root cause.

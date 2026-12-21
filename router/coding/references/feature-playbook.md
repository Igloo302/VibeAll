# Feature Playbook

Reference for full-feature jobs and micro-tweak fast-lane rules. Load when triage routes work beyond chat.

## 1. Feature granularity ruler

Size every job before writing its brief:

- **Smoke items:** 1–3 plain-language checks the user can run afterward.
- **Worker loop:** target a single cold-start worker finishing in **10–15 minutes**.
- **Hard split rule:** if a job has **more than 4 `done_when` acceptance items**, you must split it into smaller sequential jobs before dispatching. Never bundle two unrelated features into one job.

If a feature cannot be verified mechanically on at least one item, define the observable check (command output, exit code, HTTP status, file/key existence, or hash) before dispatch.

## 2. Brief template (four-section format)

Every dispatched job requires four non-empty fields:

```json
{
  "job_id": "add-csv-export",
  "goal": "Add CSV export for the filtered invoices table.",
  "boundary": "Edit only src/invoices/export.ts and its test file. Do not change database schema, auth middleware, or unrelated UI screens.",
  "return_format": "Return JSON <= 200 words: { conclusion, evidence: [path:line], unfinished: [] }. No source dumps.",
  "done_when": [
    "Export button triggers a UTF-8 CSV download with header row and filtered rows only.",
    "Run `npm test -- src/invoices/export.test.ts` and exit 0.",
    "Run `node -e \"import('./src/invoices/export.ts')\"` or build check exits 0 with no new errors."
  ]
}
```

Validate and persist it with:

```bash
node router/coding/scripts/dispatch.mjs --input <brief.json>
```

### Good vs bad examples

| Field | Positive example | Negative example (reject) |
| :--- | :--- | :--- |
| `goal` | "Add rate-limit retry (max 3 attempts, exponential backoff) to `fetchWeather`." | "Improve API reliability." |
| `boundary` | "Touch only `src/api/weather.ts` and `tests/weather.test.ts`. No new dependencies." | "Make whatever changes are needed." |
| `return_format` | "JSON <= 200 words with `conclusion`, `evidence` pointers, and `unfinished` list." | "Summarize what you did." |
| `done_when` | "Run `node --test tests/weather.test.ts` -> exit 0; HTTP 429 retries at most 3 times and returns typed error on 4th failure." | "Looks good and feels resilient." |

### Common rejection reasons

- Missing any of `goal`, `boundary`, `return_format`, or `done_when`.
- Empty strings or empty `done_when` array.
- Every `done_when` item is subjective prose with no mechanically checkable condition (no command, exit code, status code, file/pattern check, or explicit `check` field).
- More than 4 acceptance items in one job — split first.

## 3. Micro-tweak fast lane

Use the fast lane only when **all** of these hold:

- Copy, color, spacing, font size, icon swap, or a single obvious localized fix.
- No change to behavior, data flow, API contract, auth, payments, schema, CI, or environment variables.
- Expected touch is at most 1–3 files.

### Fast-lane procedure

1. Edit directly — do not create a full job brief or cold-start dispatch.
2. Run the quickest relevant check (syntax, lint, targeted test, or visual check).
3. Verify you stayed inside the boundary (≤ 3 files, no risky paths).
4. Report the outcome in plain language (see `human-report-style.md`).

### Immediate escalation trigger

Stop and promote to a full feature job if any of these happen during a micro-tweak:

- More than 3 files need changes.
- A quick edit unexpectedly affects behavior or state logic.
- A second unrelated issue appears.
- The first check fails twice on the same root cause.

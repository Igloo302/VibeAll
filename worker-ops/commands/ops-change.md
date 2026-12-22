# /ops-change — Planned change with rollback (`T2/T3`)

1. Confirm backup (usability-checked) and rollback steps are written. Small reversible `T2` changes broadcast notice and execute immediately by default; risky `T3` changes wait for human approval.
2. Execute and verify post-change state. Trigger rollback only after confirming a real failure (rule out transient network jitter or verification timeout).
3. **Rollback failure = hard stop:** close `stopped:escalated` immediately and hand over to the human — forbid consecutive ad-hoc repair attempts.
4. Regardless of outcome (success, partial failure, or post-rollback), always produce a doc write-back draft.

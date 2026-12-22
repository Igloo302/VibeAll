# /sync-comments — Review comment patrol (`T1/T2`, `delta-sync`)

1. Scan in-review PRDs for unresolved comments; skip dead/archived links.
2. Dedupe by `comment_id`; comments idle > 14 days do not trigger a report.
3. Nothing new: one-line skip. Otherwise classify every comment into **3 buckets**:
   - **No scope change:** absorb directly.
   - **Scope change:** return to `/align` for re-review.
   - **Conflict:** escalate to human decision.

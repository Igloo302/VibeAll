# /sync-comments — Review comment patrol

1. Scan in-review PRDs for unresolved comments; skip dead/archived links.
2. Dedupe by comment_id; comments idle > 14 days do not trigger a report.
3. Nothing new: one-line skip. Something pending: draft replies split
   into A (answer directly) and B (needs human decision), with questions.

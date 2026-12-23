# /sync-comments — Review comment patrol (`T1/T2`, `delta-sync`)

1. Load comment fetch steps from `references/collab-adapter.md`; scan in-review PRDs for unresolved comments; skip dead/archived links.
2. Dedupe by `comment_id`; comments idle > 14 days do not trigger a report.
3. Nothing new: one-line skip. Otherwise classify every comment into **buckets**:
   - **No scope change:** absorb directly into drafts or checklist items.
   - **Scope change (no premise/schedule overturn):** return to `/align` for re-review.
   - **Premise overturn** (problem statement, users, metrics, core assumptions) **or schedule overturn** (Now/Next ordering, target dates, Ready-for-Dev freeze): **never absorb** — run `/align` if only ordering/scope reorder; otherwise **escalate to human** with one-line reason.
   - **Conflict:** escalate to human decision.

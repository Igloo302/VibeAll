# /sync-comments — Review comment patrol (`T1/T2`, `delta-sync`)

1. Load comment fetch steps from `references/collab-adapter.md`; scan in-review PRDs for unresolved comments; skip dead/archived links.
2. Dedupe by `comment_id`; comments idle > 14 days do not trigger a report.
3. Nothing new: one-line skip. Otherwise classify every comment into **3 buckets**:
   - **No scope change:** absorb directly into drafts or checklist items.
   - **Scope-only change:** return to `/align` for re-review.
   - **Conflict or premise/schedule overturn:** escalate to human decision.
4. **Explicit rule:** a comment overturning the premise (problem, users, metrics, core assumptions) or the schedule (`Now/Next`, target dates, Ready-for-Dev freeze) must NOT be absorbed. Scope-only comments go to `/align`; everything else escalates to a human with a one-line reason.

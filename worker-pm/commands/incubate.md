# /incubate — Pre-flight check + feature incubation (`T1/T2`, `prd-step`)

1. Check the request against `roadmap-now`: is it in Now? Is its core assumption spike-validated? If not, stop and ask: spike first, or insert-and-remove one Now item?
2. Triage `Micro / Spike / Single-feature / Cross-platform`. Spike gets a validation card, not a PRD.
3. Draft locally in `drafts/`; blind-review per level caps; end with a decision checklist. Closes independently of `/align`.
4. Cloud reads/writes (Spike table rows, publishing a finalized draft, status sync) go through `references/collab-adapter.md` only.

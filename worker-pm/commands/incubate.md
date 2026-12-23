# /incubate — Pre-flight check + feature incubation (`T1/T2` local, `T3` cloud, `prd-step`)

1. Check the request against `roadmap-now`: is it in Now? Is its core assumption spike-validated? If not, stop and ask: spike first, or insert-and-remove one Now item?
2. Triage `Micro / Spike / Single-feature / Cross-platform`. Spike gets a validation card, not a PRD.
3. Draft locally in `drafts/` (`research-` / `prd-` / `prd-patch-` / `proto-` prefixes per type); blind-review per level caps; end with a decision checklist. Closes independently of `/align`.
4. Cloud **reads** and any **write** (Spike rows, publish, status) — vendor CLI templates and title rules live only in `references/collab-adapter.md`; never inline `lark-cli` / `meegle` here.
5. **Final publish (`T3`):** after human confirms a finalized draft, follow **Final publish** in `collab-adapter.md` (3 steps: titled push → archive local → link-only in `roadmap-now`). Spike-only runs stop at the validation card or Spike row write (`T3` after checklist + human confirm per `collab-adapter.md`), not full doc publish.

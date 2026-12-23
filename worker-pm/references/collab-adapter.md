# Collaboration cloud adapter (Feishu / Lark / Meegle)

**Single seam for vendor CLIs.** PM commands (`/align`, `/incubate`, `/sync-comments`, `/qa`) reference this file only — do not embed Feishu, Lark, or Meegle steps elsewhere.

## Config paths (per project)

- `context/collab-config.md` (preferred) or `context/feishu-config.md`: Token location, Base/table/Field IDs, and the verified CLI command templates for this workspace.
- Never copy a Token into `context/`, `drafts/`, or chat — record only where it lives.
- Bodies, status, defects, and tasks stay in the cloud; local `context/` holds goals and decisions only. Never maintain a second board.

## CLI templates (`lark-cli` / `meegle`)

Verify flags against the installed CLI on first connect and write the verified form back into `context/collab-config.md`; substitute IDs from config and never guess them.

| Need | Vendor template |
| :--- | :--- |
| Pull requirement pool / Spike rows | `lark-cli bitable records list --base <base_id> --table <table_id> --json` |
| Create Spike row (after validation card approved) | `lark-cli bitable records create --base <base_id> --table <spike_table_id> --fields '<json>'` |
| Update Spike / pool row | `lark-cli bitable records update --base <base_id> --table <table_id> --record <record_id> --fields '<json>'` |
| Sync defect row (after `/qa`) | `lark-cli bitable records create --base <base_id> --table <bug_table_id> --fields '<json>'` |
| Pull Bug table | `lark-cli bitable records list --base <base_id> --table <bug_table_id> --json` |
| Pull dev progress (Meegle) | `meegle view items --project <project_id> --view <view_id> --json` |
| Push status after freeze | `lark-cli bitable records update --base <base_id> --table <table_id> --record <record_id> --fields '<json>'`; `meegle workitem update --id <workitem_id> --field status --value "<status>"` |
| Publish finalized doc | `lark-cli docs create --title "<standard title>" --file <draft.md>` |
| Create follow-up task | `lark-cli task create --title "<follow-up>" --assignee <open_id> --due <YYYY-MM-DD>` |
| Find in-review PRDs | `lark-cli drive search --query "<PRD title prefix>" --json` |
| Fetch PRD comments | `lark-cli drive comments list --doc <doc_token> --json` |
| Reply / resolve comment | `lark-cli drive comments reply --doc <doc_token> --comment <comment_id> --text "<reply>"` |

## Comment fetch (for `/sync-comments`)

1. Resolve in-review PRD doc tokens from `context/collab-config.md` or the search template; skip dead/archived links.
2. Fetch unresolved comments per doc and normalize rows: `comment_id`, `doc_link`, `snippet`, `age_days`.
3. Dedupe on `comment_id`; idle > 14 days → no report line. Keep raw pulls as `drafts/` intermediates and delete after use; never dump into `context/`.
4. Classification (buckets and escalation) stays in `commands/sync-comments.md`.

## Permission tiers (cloud)

Load `router/references/permission-tiers.md` with this file. **T1** (`/radar`, read-only patrol, `/qa` verification pass): use only **read** templates above — no cloud writes on T1 steps (`/qa` defect sync is **T3**). **T2**: local `drafts/` and `context/` edits only (no vendor write templates). **T3**: every cloud write template above (Spike/pool row create or update, defect sync, doc publish, status push, comments reply, tasks) — stop for human confirmation before executing; checklist approval alone is not sufficient.

## Final publish (`/incubate`, `T3`)

After a human confirms a finalized draft (not for Spike-only validation cards):

1. **Title** — PRD / `prd-` draft: `<feature/module name> PRD` (no `v0.x`, no date slug); `prd-patch-`: `<feature/module name> PRD patch`; `proto-`: `Prototype: <short name>`; research / `research-`: `[Competitor research|Technical research|User research|Industry research] <topic> (YYYY.MM)`.
2. **Push** — run the **Publish finalized doc** template; record only the returned cloud link.
3. **Archive** — move the local draft from `drafts/` to `archive/`; write back **only** the cloud link in `context/roadmap-now.md` (never edit body text in two places).

Intermediate naming: `drafts/<type>-<english-short-name>-YYYY-MM-DD.<ext>`; delete `*.feishu.md` / `*.json` conversion scraps after use.

## Status push (`T3`, after `/align` confirmation)

- Push cloud status only after the one human confirmation in `/align`: update status cells, publish finalized `drafts/` docs, write back only the cloud link in `roadmap-now.md`, move local draft to `archive/`.
- After `/qa`, sync defects to the cloud Bug table (`T3` human confirm before write template); no local second board.
- A failed push stops and reports `stopped:escalated` with the failed command and record ID; never silently retry or duplicate a board.

## Failure modes

- CLI missing or auth fail: stop, report one-line gap; do not invent field IDs.
- Dead/archived doc links: skip in patrol; do not write broken refs into `context/`.

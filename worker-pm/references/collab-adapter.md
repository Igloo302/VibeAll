# Collaboration cloud adapter (Feishu / Lark / Meegle)

**Single seam for vendor CLIs.** PM commands (`/align`, `/incubate`, `/sync-comments`) reference this file only — do not embed Feishu or Lark steps elsewhere.

## Config (per project)

- Local: `context/feishu-config.md` or `context/collab-config.md` (Token, Base/table IDs, Field IDs, verified CLI one-liners).
- Bodies, status, defects, and tasks stay in the cloud; local `context/` holds goals and decisions only.

## Operations (templates — substitute IDs from config)

| Need | Typical CLI surface |
| :--- | :--- |
| Pull pool / status | `lark-cli` or `meegle` read templates from config |
| Push doc / status after freeze | templates in config after human confirmation |
| Fetch PRD comments | `comment_id`, author, text, link — for `/sync-comments` |
| Personal / cross-team follow-ups | cloud Tasks, not local `context/` |

## Failure modes

- CLI missing or auth fail: stop, report one-line gap; do not invent field IDs.
- Dead/archived doc links: skip in patrol; do not write broken refs into `context/`.

## `/sync-comments` input contract

Return normalized rows: `comment_id`, `doc_link`, `snippet`, `age_days`. Dedupe on `comment_id`; idle > 14 days → no report line.

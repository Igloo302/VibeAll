
# Scheduled Patrol Prompt Suite (Vibe PM v1)

This collects Vibe PM's 3 most commonly used scheduled-task prompts, ready to plug into Mac `launchd` / `crontab`, `agy`, `claude`, `codex`, or another scheduler.

### Three basic principles
- **Never hard-code any business definitions**: The prompts do not hard-code milestone names, deadlines, Spike cases, sector keywords, document URLs, or table Tokens — at runtime everything is read dynamically from `AGENTS.md`, `.agents/commands/`, and `context/`, so schedule changes never require coming back to edit the scheduled tasks.
- **Read-only; do not change things carelessly**: Scheduled tasks must not directly modify `context/` or formal cloud documents/tables; all suggestions go to a human as a "≤400-character decision summary" for confirmation, and are then written to disk by an interactive command.
- **Overwrite, and skip when there is nothing new**: Overwrite `drafts/<task>-YYYY-MM-DD.md` by the current date; record historical IDs for deduplication, and skip directly when there is nothing new — no spamming.

---

## Task 1: Weekly `/align` schedule calibration
> Suggested frequency: Mondays at 09:00 (or 1 hour before the weekly meeting).

```text
Following this workspace's AGENTS.md and .agents/commands/align.md, run this week's schedule calibration in "read-only check + fact-checking first" mode:

1. Dynamically read the latest data (do not read archive/):
   - Read context/roadmap-now.md, context/decisions.md, and the collaboration config file (e.g. context/feishu-config.md).
   - Using the verified CLI templates in the config file, fetch active requirement-pool records, Spikes table validation records (if configured), open P0/P1 walkthrough bugs, and engineering-view progress (if any CLI errors, mark [Data source fetch failed: command and error] at the top; never make anything up).
2. Produce a diagnosis using align.md's 5 checks:
   - All milestones, deadlines, the Now/Next queue, Spike validation items (following the Spikes table's latest status and conclusions; check items that have reached a conclusion and items not yet started past their planned window), performance red lines, and active ADRs follow the context/ read in real time; strictly distinguish [Verified fact] from [AI inference/suggestion], and mark undecided metrics as "suggested value, to confirm".
3. Read-only requirements and output:
   - Do not modify any files under context/, and do not write back to formal cloud data.
   - Overwrite the full report into local drafts/align-YYYY-MM-DD.md.
   - Print a ≤400-character "Weekly Schedule Calibration Summary" to standard output (1-2 lines on deadlines and risk warnings + a suggested-actions table + at most 2-3 option A/B decision questions + the local report path), and wait for the user to reply "confirm" before the interactive /align syncs it to disk.
```

---

## Task 2: Weekly `/radar` external-signals patrol
> Suggested frequency: run on a schedule every Friday or Sunday. No fixed sector is preset; search topics are set automatically from current requirements, the Roadmap, and ADRs.

```text
Following this workspace's AGENTS.md and .agents/commands/radar.md, run this week's external-signals patrol in "read-only collection + fact-checking first" mode:

1. Dynamically read the current state and deduplicate (do not read archive/):
   - Read context/product-bible.md, context/roadmap-now.md, context/decisions.md, and the collaboration config file.
   - Using the config file templates, fetch the latest active items from the cloud requirement pool (on failure, mark [Requirement pool fetch failed] at the top and degrade to deriving from local context/ only).
   - If drafts/ has the most recent radar-*.md, read its titles and signal list to deduplicate; merge in feedback material newly added to the workspace this week.
2. Dynamically set topics and search public information from the last 7 days:
   - Based on the current positioning, Now/Next and Spike assumptions, the active requirement pool, and active ADRs, automatically set 3-5 search topics (always reserving 1 topic for counter-evidence).
   - Every fact must carry a real source link and publication date, strictly distinguishing [Verified fact] from [AI inference/assumption]; if there is no new activity or search is limited, say so honestly — never make anything up.
3. Read-only requirements and output:
   - Do not modify any files under context/, and do not write back to formal cloud data.
   - Overwrite the full briefing (opening with this week's search topics and their basis) into drafts/radar-YYYY-MM-DD.md.
   - Print a ≤400-character "This Week's Signals Summary" to standard output (focus areas + Top 3 important signals + at most 2-3 suggested landing-point proposals + the local briefing path), and wait for the user to confirm before triggering follow-up processes.
```

---

## Task 3: Weekday `/sync-comments` review-comment patrol
> Suggested frequency: once per weekday (e.g. 09:30 or 17:30). It automatically scans all PRDs that are "in review / in solution design", supports `comment_id` deduplication, and skips directly when there are no new comments.

```text
Following this workspace's AGENTS.md and .agents/commands/sync-comments.md, check cloud PRD review comments in "read-only patrol + deduplication" mode:

1. Find PRDs in review and fetch unresolved comments (do not read archive/, archived, or deleted documents):
   - Read the collaboration config file, context/product-bible.md, context/roadmap-now.md, and context/decisions.md.
   - Using the config file templates, fetch requirement-pool records whose status is "in review / in solution design" and that contain a PRD link, merge and deduplicate them with the links marked as active core PRDs in the config file; automatically skip document URLs already marked "deleted / archived" in the config file (do not re-trigger CLI errors), and fetch unresolved comments for each remaining active PRD (if the CLI errors on a genuinely active document, mark [Data source fetch failed: command and error] at the top; never make anything up).
2. Deduplication and skip rules (to prevent stale comments from spamming):
   - If drafts/ has the most recent comments-*.md, read the recorded comment_ids and distinguish "new comments", "recently unresolved (48h–14 days)", and "long-pending (>14 days with no new reply since last time)".
   - Long-pending items (>14 days with no new reply) do not trigger a full report: if no active PRD has new comments, new replies, or unresolved comments within "48h–14 days", print just one line, "No new or recently overdue unresolved PRD comments today (plus N historical pending items >14 days); no action needed", and finish without generating a new file.
3. Organization and read-only output:
   - Organize per sync-comments.md's two classes (Class A: draft replies / Class B: flag conflicts with Non-Goals or ADRs and give option A/B); long-pending items are mentioned only as a count in the summary line — do not re-copy old draft replies.
   - Do not automatically reply to/resolve comments or modify text in the cloud, and do not modify context/.
   - When there are comments to handle, overwrite the full list (including comment_ids) into drafts/comments-YYYY-MM-DD.md, print a ≤400-character decision summary and the file path to standard output, and wait for the user to confirm before the interactive /sync-comments executes.
```

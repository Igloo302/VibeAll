In the Vibe Coding era, AI has amplified coding speed 10x, but many teams have instead fallen into a different kind of internal friction: **quickly building the wrong feature, polishing peripheral experience only to discover the core hypothesis does not hold, PRDs getting longer and longer while nobody reads them, and the AI forgetting last week's agreed boundaries every time a new session opens.**

The cause is the same as on the engineering side: **doing product management through the chat box alone, without turning schedule goals, validation order, and quality checks into fixed files and processes.**

Based on practice in real software-and-hardware product projects, we distilled this **Vibe PM v1** workflow, which connects to downstream Vibe Coding: upstream, a "dynamic Roadmap + Spike first + independent review" pins down direction and boundaries; downstream, it is handed directly to Vibe Coding for engineering delivery, and humans keep their energy for key decisions and acceptance.

## 1. Core approach: goals locally, collaboration in the cloud, results as a checklist

1. **Local and cloud each mind their own business; never edit both sides at once**:
   - **Internally (AI + yourself) use local `.md`; externally (team collaboration) the cloud is always authoritative**: local `context/` holds only product background, schedule goals for the next 1-2 months, active ADRs, and tool configuration. Keep it strictly short, and regularly archive historical logs and closed items into `archive/` to prevent it from bloating over time.
   - **The cloud collaboration platform manages body text, status, defects, and follow-up items** (such as Feishu Docs, Bitable, Meegle engineering views, and **Feishu Tasks**). Keep three kinds of to-dos separate: engineering/requirements/Bugs go to the board, product decisions awaiting a decision go to `decisions.md`, and personal and cross-department follow-ups all go to Feishu Tasks -- local `context/` does not maintain a second board or a miscellaneous to-do list.
   - **3-step publishing for finalized documents**: AI first drafts live in local `drafts/` for fast editing; once decided and finalized, push to the cloud (titles use a Chinese format -- for a PRD, `<feature/module name> PRD`, **with no English short name, date, or `v0.x` minor version number**; research, as a time snapshot, uses `[Competitor research / Technical research / User research / Industry research] <core subject/topic> (YYYY.MM)` to mark the dimension and month). Immediately after pushing, move the local draft into `archive/`, leave only the cloud link in `roadmap-now.md`, and afterwards edit only the cloud version.
2. **Run a Spike to validate first, then write the full PRD**:
   - The traditional approach is "think it through -> write a PRD of several thousand words -> schedule development"; in Vibe Coding, producing a testable prototype costs less than writing a long document.
   - When high-risk technical feasibility, hardware/performance red lines, or core user value are not yet proven, first open a **Spike** (spelling out the hypothesis to validate, the minimal validation method, pass/stop-loss criteria, and the budget in person-days) and go straight into engineering for real testing; write the full PRD only after validation passes, and if falsified, stop the loss immediately and record it in an ADR.
3. **Replace long-form output with a concise decision checklist**:
   - After a process runs, do not paste several thousand words of full text into the conversation; give only a concise checklist: output paths + independent review results + at most 2-3 option A/B questions with recommendations, so a human can decide within 3 minutes.

## 2. Five-layer directory structure

```text
your-product-workspace/
├── AGENTS.md                     # [Layer 1] Overall conventions (≤80 lines): tiered handling, division-of-labor boundaries, pre-start checks, and output format
├── context/                      # [Layer 2] Background and current state (kept concise and short)
│   ├── product-bible.md          # Product positioning, target users, core metrics, and glossary (<150 lines)
│   ├── roadmap-now.md            # Current schedule: this period's main goal, deadline, explicit not-doing list, Now/Next queues
│   ├── decisions.md              # ADR decision records (Active/Superseded) + must-check review checklist
│   └── feishu-config.md          # Collaboration platform Token, real field mappings, and verified CLI command templates
├── .agents/
│   ├── skills/                   # [Layer 3] Domain Skills (research, prd-development, review-loop, prototype)
│   └── commands/                 # [Layer 4] 6 commonly used commands
│       ├── incubate.md           # /incubate: pre-start check + requirements incubation process
│       ├── align.md              # /align: schedule rearrangement + post-meeting cleanup + weekly scheduled calibration
│       ├── sync-comments.md      # /sync-comments: review comment handling + weekday scheduled checks
│       ├── qa.md                 # /qa: product walkthrough syncing the Bug table + filling gaps into the review checklist
│       ├── retro.md              # /retro: post-launch retrospective + verifying hypotheses to push Next -> Now
│       └── radar.md              # /radar: dynamic external developments check + weekly scheduled briefing
├── drafts/                       # Local AI drafts (fast editing; moved to archive/ after publishing to the cloud)
└── archive/                      # Historical archive (not read by default, to keep old conclusions from interfering with current work)
```
Layer 5 is **local CLI collaboration**: through locally logged-in command-line tools such as `lark-cli` and `meegle`, read and write cloud Bitable tables, document comments, and engineering views directly, saving manual copy-pasting.

- **File naming that does not bloat `AGENTS.md`**: local `drafts/` uniformly uses `<type>-<english-short-name>-YYYY-MM-DD.<ext>` (`prd-` / `prd-patch-` / `research-` / `proto-` / `align-` / `align-meeting-` / `comments-` / `radar-`). The rules are written directly into the output paths of each `.agents/commands/*.md`, with only one fallback line left in the `AGENTS.md` directory table; intermediate files produced by pushing to the cloud or running scripts (`*.feishu.md` / `*.json`) are deleted after use and not kept in `drafts/`.
- **Bitable usage for POCs and Spikes**: when there are more than 10 pre-research topics, do not build a separate isolated board; instead, create `POC projects` and `Spikes` subtables inside **the same Bitable base**, bidirectionally linked with the `requirements intake` table. Spikes are recorded directly in the table, not written as local MD; during validation, only the `Spikes` table status is changed (the requirements pool pulls it in automatically via Lookup), and `/align` pulls the `Spikes` table directly to check conclusions and overdue reminders.

## 3. Dynamic Roadmap: solving "humans forget too, and the order was never thought through"

Static Roadmap documents go stale quickly. Vibe PM keeps the schedule fresh through **quantity caps + three common trigger points**:

- **Quantity caps and dependency chains**: `context/roadmap-now.md` limits `Now ≤ 3` and `Next ≤ 5`; everything else goes to the cloud requirements pool. Each `Now` item is marked as `Spike` or `Feature`, with its core risk and stop-loss line; each `Next` item states its `Blocked By` unlocking condition.
- **Trigger 1 -- run `/align` any time to rearrange and clean up meetings**: whenever there is a new idea or the order gets messy, run it; it enforces **one in, one out** (to jump the queue, something must be moved out), a split-out-Spike check, and a dependency-order check. After a key design/engineering review meeting, throw the Feishu Minutes or meeting notes directly to `/align`; it filters out process filler and extracts only 4 kinds of changes (decided ADRs / schedule ordering / PRD and downstream Spec patches / exposed gaps and Bugs), and the raw transcript is not written into `context/`. Before a meeting, you can also use `/align agenda` to assemble option A/B topics from "items awaiting a decision" in 30 seconds. After confirmation, update `roadmap-now.md`, `decisions.md`, and cloud status in one go.
- **Trigger 2 -- `/incubate` pre-start check**: if a requirement you want to incubate is not in the `Now` queue, or its prerequisite hypothesis has not yet passed Spike validation, stop and ask the human: build a Spike to validate first, or jump the queue and move something out?
- **Trigger 3 -- weekly scheduled `/align` calibration**: on schedule, pull the requirements pool, the `Spikes` table, the Bug table, and engineering progress, and proactively flag deadline risks, items stuck for more than 3 days, and `Next` items that can be unlocked into `Now`.

## 4. Four rules for quality

1. **Tier by complexity (L0 / Spike / L1 / L2)**:
   - **L0**: copy/parameter tweaks; output the change description directly in the conversation.
   - **Spike**: unproven high-risk hypotheses; record directly in the `Spikes` table (or produce a 10-line validation card) and go into Vibe Coding for real testing.
   - **L1 (single-point requirement)**: at most 1 research Skill + 1 round of independent review.
   - **L2 (cross-device / core software-and-hardware requirement)**: at most 2 research Skills + at most 2 rounds of independent review.
2. **Start a fresh independent Subagent to pick faults (without the generation process)**:
   - For review, start a separate read-only Subagent; do not pass the chat history from writing the draft (to avoid going easy by following its own line of thought), and require that **the review model's capability ≥ the writing model's**. At the same time, pass in `product-bible`, `roadmap-now`, `decisions`, and the must-check review checklist, covering the three perspectives of engineering, testing, users, and the boss.
   - Automatic P0 fixing has strict round caps (L1 limited to 1 round, L2 to 2 rounds); if P0s remain unresolved past the cap, stop and hand it to a human to decide.
3. **Prototypes only where needed**: only 2D interface flows, configuration panels, and complex forms use `prototype` to generate a single-file HTML Demo; underlying mechanisms, system interactions, and performance red lines are always drawn clearly with Mermaid state machines/sequence diagrams -- never prototype for the sake of prototyping.
4. **Continuously add lessons learned to the checklist**:
   - When a `/qa` walkthrough finds rework caused by "the PRD omitted exception states/device-side boundaries," automatically distill 1 check item and add it to the **must-check review checklist** in `decisions.md`, so the next independent review watches for it automatically.
   - A `/retro` retrospective does not just look at data; it also verifies the hypothesis conclusions in `roadmap-now.md`, pushes `Next -> Now` unlocking, and marks overturned ADRs as `Superseded`.

## 5. Three background scheduled tasks (read-only + dynamic + deduplicated)

The prompts for the 3 accompanying scheduled tasks are all in 03-scheduled-patrol-suite:
- **Weekly `/align` schedule calibration**: pull the requirements pool + the `Spikes` table (if any) + the Bug table + engineering progress, and output 5 checks, Spike conclusion verification, and suggestions for cutting requirements.
- **Weekly `/radar` external developments check**: do not hardcode a track; each time, dynamically derive 3-5 search topics from `product-bible`, `roadmap-now`, `decisions`, and the requirements pool (always reserving 1 topic specifically for finding counter-evidence and challenging existing ADRs).
- **Weekday `/sync-comments` review comment check**: automatically scan unresolved comments on PRDs under review (skipping dead-link URLs marked "Deleted / Archived"), deduplicate by `comment_id`; old comments with no new reply for >14 days do not trigger a full report; if there is nothing new, skip with one line; if there are comments to handle, draft replies and decision questions in categories A/B.

Once this process runs smoothly, PMs no longer burn time on "writing long documents nobody reads, manually syncing multiple boards, and digging through chat history for old conclusions," and can concentrate on what is truly valuable: **defining goals clearly, ordering validation correctly, and making key trade-offs**.

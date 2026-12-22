
# New Product Workspace 0-to-1 Initialization Prompt (Vibe PM v1)

Help me set up a **Vibe PM v1** workspace from scratch for a brand-new product project (five-layer directory structure + dynamic Roadmap with Spike-first + tiering by complexity + independent Subagent review + a lean decision checklist).

### Basic constraints (must follow)
1. **Build only the skeleton; do not invent business content**: This round only initializes workflow specs, background templates, and common commands. Do not invent unconfirmed business metrics, competitor data, or feature requirements.
2. **Report the plan first; write files only after confirmation**: Do not create any files yet. First complete the Step 1 plan report based on my product brief at the bottom, and only start writing files after I reply "confirm".
3. **Keep local and cloud responsibilities clear**: Local `context/` holds only product background, the current schedule, active decisions, and tool config; requirement text, active status, and bug tracking all follow the team collaboration platform (e.g. Feishu Docs / Base / project views) as the source of truth — do not maintain a second board locally.

---

### Step 1: Align on the initialization plan and report to me (do only this step now)
Based on the product brief I provided, briefly report the following 5 parts of the plan:
1. **Directory structure and paths**: Confirm you will avoid cloud-drive sync directories prone to conflicts (a purely local directory is recommended), and plan out `AGENTS.md`, `context/`, `drafts/`, `archive/`, and `.agents/commands/`.
2. **First-phase goal and explicit Non-Goals list**: Based on the project stage, draft the time range for `context/roadmap-now.md`, a placeholder for this phase's single main goal, the deadline, and the explicit Non-Goals list.
3. **First-phase `Now / Next` queue and `Spike` identification**: Pick out the technical, hardware, or value assumptions most likely to blow up and Spike them first; lay out a `Now` queue with WIP ≤ 3 and its prerequisites.
4. **Collaboration platform integration plan**: Confirm the team collaboration tools (e.g. Feishu `lark-cli` + `meegle` / Linear / Notion, etc.) and the field mapping for the config file `context/collab-config.md` (or `feishu-config.md`).
5. **Domain Skills and prototype boundaries**: Confirm which research / PRD / review / prototype Skills to attach, and spell out when to build a 2D interface prototype and when to use a Mermaid state machine directly.

---

### Step 2: After I confirm, create the files to the following standard
Once I reply "confirm", create the following:

#### 1. Root `AGENTS.md` (keep it within 50–80 lines, plain language, no filler, covering 6 parts)
- **1. Priority and tiered handling**:
  - Priority: the user's current instruction > facts and collaboration-safety requirements > **this `AGENTS.md` and `.agents/commands/`** > domain Skills (`.agents/skills/`, for content-structure reference only; interaction style, file paths, and output format always follow this spec — do not let a community Skill's one-question-at-a-time interrogation or git branch rules pull you off course).
  - **Tiering by complexity**:
    - **L0 (small change)**: Copy tweaks, small dialog changes, field renames — spell out the change directly in the conversation, without the full process or review.
    - **Spike (validation item)**: When a high-risk technical, hardware, or value assumption is not yet proven, do not write a full PRD; just list "assumption + minimal validation method + pass/stop-loss criteria + time limit" and go straight into Vibe Coding hands-on testing; turn it into a formal requirement only after it passes.
    - **L1 / L2 (formal requirement)**: Go through `/incubate` (L1 single-point requirements use at most 1 research Skill + 1 round of independent review; L2 cross-platform / software-hardware / core-milestone requirements use at most 2 research Skills + at most 2 rounds of independent review).
- **2. Facts and writing requirements**: Strictly distinguish `[Verified fact (with source/link)]` from `[AI inference/assumption]`; put conclusions first; no vague filler or invented jargon.
- **3. Feishu/cloud vs. local division of labor**:
  - **Local `.md` internally, cloud as source of truth externally**: AI first drafts go in local `drafts/` for fast editing; once a final version is confirmed by a human, publish it to the cloud (use the English title format: PRDs use `<feature/module name> PRD` with no English short name/date/`v0.x` minor version; research uses `[Competitor research/Technical research/User research/Industry research] <core subject/topic> (YYYY.MM)` to mark the dimension and month), then immediately move the local draft into `archive/`, keep only the cloud link in `roadmap-now.md`, and never edit the text in both places at once again.
  - Cloud documents that are "in review / already launched" must not be overwritten directly; only leave comments suggesting changes.
  - Do not read `archive/` by default unless a human explicitly asks to dig up old material.
- **4. Requirement incubation process (`/incubate`)**:
  - Step 0 **pre-flight check**: Must read `context/roadmap-now.md` and `context/decisions.md`; if the work deviates from this phase's main goal, hits the explicit Non-Goals list, conflicts with an active ADR, or is **not in the `Now` queue / its prerequisite assumption has not yet passed Spike validation**, stop immediately, list options, and let a human decide.
  - Steps 1–5: Fill in the background → controlled research (L1≤1 / L2≤2) → write a standard PRD (must include Non-Goals, device-side/system boundaries, the four exception states, analytics events, and quantifiable acceptance criteria) → **open a fresh independent Subagent with no conversation history to poke holes** (the review model's capability must be ≥ the drafting model's; pass in `product-bible`, `roadmap-now`, `decisions`, and the review checklist; L1 fixes at most 1 round, L2 at most 2 rounds — if P0s remain, stop and let a human decide) → prototype as needed (only 2D interfaces get an HTML Demo; low-level/system-level work uses a Mermaid state machine instead).
- **5. Lean decision checklist**: Do not paste thousands of words of full text into the conversation; output only "completed paths + independent review result + at most 2–3 option A/B questions with a recommendation".
- **6. Directory and the 6 common commands**: `/incubate`, `/align`, `/sync-comments`, `/qa`, `/retro`, `/radar`; in the `drafts/` entry, add one line as a naming-format fallback (`<type>-<english-short-name>-YYYY-MM-DD.<ext>`, delete intermediate files after use) without starting a new paragraph that bloats `AGENTS.md`.

#### 2. Four background files in `context/` (keep them short; periodically archive historical logs and closed items into `archive/`)
- `context/product-bible.md` (<150 lines): Product positioning, target users, core-metric placeholders, system boundaries, and glossary.
- `context/roadmap-now.md` (within 1 page): This phase's main goal, deadline, explicit Non-Goals list, `Now` (WIP ≤ 3, including type/core assumption/validation and stop-loss criteria/prerequisites), `Next` (WIP ≤ 5, including unlock conditions), one-in-one-out, and Spike-first rules.
- `context/decisions.md`: Decision records with `ADR-XXX` numbers and `Active / Superseded` status + a `review checklist` (continuously extended by `/qa` and `/retro`).
- `context/feishu-config.md` (or the corresponding collaboration-platform config): Token, field mapping, and verified CLI command templates (do not maintain a board locally; if the pre-research scale is large, you may build linked `POC Projects` and `Spikes` sub-tables inside **the same Base**, and register the `table_id` and fetch templates here).

#### 3. Six commands in `.agents/commands/` (write the `drafts/` naming convention directly into each command's output paths)
- `incubate.md`: Pre-flight check + `Spike / L0 / L1 / L2` process (output files named `research-` / `prd-` / `prd-patch-` / `proto-<english-short-name>-YYYY-MM-DD.<ext>` respectively; delete conversion intermediates such as `*.feishu.md` / `*.json` after use; if a `Spikes` Base table exists, record Spikes directly in the table instead of writing local MD) + decision checklist template + **3-step final publishing** (push to the cloud with the standard title: PRDs carry no `v0.x`, research uses `[Type] <topic> (YYYY.MM)` → move the local draft into `archive/` → write back only the cloud link in `roadmap-now.md`).
- `align.md`: A schedule-reordering and post-meeting cleanup command that can run anytime (paste in design/engineering meeting notes and it automatically extracts 4 kinds of changes to sync ADR/schedule/PRD patches; post-meeting reports are named `drafts/align-meeting-YYYY-MM-DD.md`; personal and cross-team follow-ups are created as Feishu tasks; it automatically fetches the `Spikes` table to check conclusions and overdue reminders, generates the pre-meeting agenda, checks one-in-one-out, and splits out Spikes) + a weekly scheduled-task prompt.
- `sync-comments.md`: Automatically finds unresolved comments on PRDs in review (skipping dead-link URLs marked "deleted / archived"), split into Class A (can reply and fix directly) / Class B (needs a product decision; flag conflicts with ADRs / Non-Goals); old comments with no new reply for >14 days do not trigger a full report + a weekday scheduled-task prompt.
- `qa.md`: Outputs a bug table against the PRD's four exception states and acceptance criteria, syncs it to the defect system, and adds PRD gaps into the review checklist in `decisions.md`.
- `retro.md`: Reviews deviations against the original PRD metrics, checks whether the assumptions in `roadmap-now.md` passed and drives `Next -> Now` unlocks, and updates the background docs.
- `radar.md`: Based on `product-bible`, `roadmap-now`, `decisions`, and requirement-pool activity, sets 3–5 search topics for the week (always reserving 1 topic for counter-evidence), then deduplicates and outputs a briefing and proposals + a weekly scheduled-task prompt.

#### 4. `drafts/` and `archive/` directories
- Create empty `drafts/` (local drafts) and `archive/` (historical archive).

---

### [Required] My product project brief
- **Product name and one-line positioning**:
- **Core target users and core scenarios**:
- **The single phase goal and deadline for the next 1–2 months**:
- **The 1–2 most uncertain high-risk assumptions right now (for setting up the first Spikes)**:
- **Team collaboration platform and CLI tools** (e.g. Feishu `lark-cli` + `meegle` / Notion / Linear / local Markdown only):
- **Boundaries explicitly out of scope this phase (Non-Goals, optional)**:

Now start the Step 1 plan report.

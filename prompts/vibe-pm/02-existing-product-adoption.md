
# Adopting an Existing Product Project — Prompt (Vibe PM v1)

Help me adopt a **product project that is already underway** into the **Vibe PM v1** workflow without loss (five-layer directory structure + dynamic Roadmap + collaboration-platform integration + 6 common commands).

### Basic constraints (must follow)
1. **Do not delete old files carelessly**: Never delete or overwrite existing PRDs, research documents, or cloud Base data on your own; move historical drafts into `archive/` only after getting my consent.
2. **Inventory and diagnose first; change only after confirmation**: Do not change any files or cloud tables yet. First complete the Step 1 inventory report, and only proceed after I reply "confirm".
3. **Do not invent config or metrics**: Cloud Tokens, field IDs, and CLI commands must be verified by actually testing them; leave missing quantified goals or deadlines as `[to fill in]` for now — do not make them up.

---

### Step 1: Current-state inventory and adoption diagnosis (do only this step now)
Scan the current workspace (and run read-only connectivity tests using the links/CLI I provided), and report the following 5 items:
1. **Existing document inventory**: List the workspace's existing files, distinguishing which should be distilled into `context/product-bible.md`, `context/roadmap-now.md`, and `context/decisions.md`, and which old drafts you recommend archiving into `archive/`.
2. **Collaboration platform connectivity and field check** (if applicable): Test the local CLI (e.g. `lark-cli` / `meegle`) connectivity; read the real column names/Field IDs of the existing requirement pool, bug table, and the same-base `POC Projects` / `Spikes` tables (if any); point out which necessary fields are missing (e.g. `review status`, `PRD link`, `milestone`), whether there are dead links pointing to deleted/archived documents, and how to fill the gaps.
3. **Duplicate-maintenance and directory-hygiene check**: Check whether a board is being maintained in both local and cloud, whether local `drafts/` is piled up with published text or conversion intermediates (`*.json` / `*.feishu.md`), whether `context/` is piled up with historical logs, whether the workspace sits in a OneDrive/iCloud directory prone to file locking, or whether old prompts conflict with each other.
4. **First-phase `Now / Next` and Spike draft**: Pick no more than 3 items from the existing main line for `Now`, mark which ones should first be split into **Spikes** for validation, and sort out the `Blocked By` dependencies for `Next`.
5. **List of files to create and change**: List the files to create or adjust (`AGENTS.md`, the 4 files in `context/`, the 6 commands in `.agents/commands/`).

---

### Step 2: After I confirm, carry out the adoption
Once I reply "confirm", proceed in this order:
1. Set up `context/`, `drafts/`, `archive/`, and `.agents/commands/`, and move the old drafts confirmed for archiving into `archive/`.
2. Generate a lean `AGENTS.md` (≤80 lines, plain language, no jargon, including `L0 / Spike / L1 / L2` tiering, the pre-flight check, independent Subagent review, and the lean decision checklist requirement).
3. Distill from the existing documents and write `context/product-bible.md`, `context/roadmap-now.md` (including the `Now/Next` queue and Spike list), `context/decisions.md` (including ADR status and the review checklist), and `context/feishu-config.md` (Token, real Field IDs, and CLI command templates verified by testing; if `POC Projects` / `Spikes` sub-tables were built in the same Base, register their `table_id` and fetch templates as well).
4. Write the 6 common commands (`/incubate`, `/align`, `/sync-comments`, `/qa`, `/retro`, `/radar`): write the local `drafts/` naming convention (`<type>-<english-short-name>-YYYY-MM-DD.<ext>`, delete intermediate files after use) directly into each command's output paths without bloating `AGENTS.md`; `incubate.md` includes the 3-step final publishing (push to the cloud with the standard English title: PRDs carry no `v0.x`, research uses `[Type] <topic> (YYYY.MM)` → move the local draft into `archive/` → keep only the link); `align.md` automatically fetches the `Spikes` table (if any) to check assumption conclusions; `sync-comments.md` includes dead-link skipping and >14-day stale-comment skipping logic.
5. Finally, output an **adoption acceptance checklist**: list the CLI commands verified as working, the `[to fill in]` items still needing manual completion, and the first `/align` or `/incubate` task you recommend for a trial run.

---

### [Required] Basic information about my current project
- **Existing local workspace path**:
- **Core strategy/PRD document paths or cloud links**:
- **Requirement pool / bug table / engineering board links (if any)**:
- **Collaboration CLI installed on this machine (e.g. `lark-cli` / `meegle` / none)**:
- **The 1–2 most core milestones and deadlines of the current phase**:

Now start the Step 1 current-state inventory.

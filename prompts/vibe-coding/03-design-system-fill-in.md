
# Fill In the Design System for an Existing Project — Prompt (Vibe Coding v2.2)

I need you to fill in a minimal Design System spec (`docs/design-system.md`) for this existing project, and wire the Design Gate into the existing `AGENTS.md` workflow.

### Strict constraints
1. **Do not touch business code**: Never modify any existing business code or style files.
2. **Scan and align first, write files later**: Do not write any files yet. First complete the scan in Step 1 and report back; only proceed to Step 2 after I reply "confirm".
3. **Only write facts and real paths**: Every Token, component name, and file path you extract must come from real code or from visual designs I provided. Do not make anything up.

---

### Step 1: Scan the existing code and visual designs, then report (do only this step now)
Based on the existing codebase (and the visual designs / Figma information I attached, if any), briefly report the following 4 items:
1. **Existing visual Tokens**: Scan the style/theme files (Color, Font, Spacing, CornerRadius, Shadow, light/dark mode, etc.) and list where the core Tokens currently in use are defined.
2. **Reusable UI component list**: List the ready-made base components (buttons, cards, dialogs, empty-state pages, list items, etc.) with their exact file paths.
3. **Differences between code and visual designs (if visual designs were provided)**: Compare the visual designs against the existing code, list the inconsistencies, and let me decide which side wins.
4. **Workflow integration points**: Check the root `AGENTS.md` and the location of the `/plan` command, explain where you plan to add the Design Gate rules, and confirm that `AGENTS.md` will still stay within 85–110 lines after the update.

---

### Step 2: After I confirm, update the files to the following standard
Once I reply "confirm" and make clear how to resolve the differences, complete the following 3 items (use plain, clear engineering language; do not invent obscure terms):

#### 1. Create `docs/design-system.md` (keep it to 80–100 lines, lean and practical)
Include the following 4 parts:
- **1. Core visual Tokens**: Primary/secondary/semantic colors (including light and dark mode), font size and weight hierarchy, base spacing and corner radius (prefer referencing the real constant names in the code).
- **2. Reusable component list**: List each as "component name + file path + one-line purpose". Later development should reuse these first instead of reinventing the wheel.
- **3. Interaction and the 4 boundary-state conventions**: Unify the default handling for Loading, Empty, and Error, as well as dialogs/Toasts/transition animations.
- **4. Visual source and read-only rules**: Record the core Figma links (if any); state that "this file is read-only by default for ordinary business tasks — do not hard-code color values or invent new styles on a whim; when a base Token truly needs to be added or changed, modify it on the branch as a Delta proposal marked `[DS-Update]` with the reason stated, review it strictly at merge time, and never silently rewrite it".

#### 2. Incrementally update the root `AGENTS.md` (keep the total at ≤ 110 lines)
Without breaking the existing structure, fill in 3 places:
- **Add "Design Gate and UI self-check"**:
  - `L0 / L1 (no design needed, or pure micro-interaction/animation)`: Skip Figma, spell out the interaction logic in the Spec, and verify during development with Preview or hot reload.
  - `L2 (new page / complex layout / multi-form-factor adaptation)`: Complete Plan and Design **in the same session** (only split sessions when there are 5+ complex pages and a major architecture change); after confirmation, write the final Figma Frame link/Node ID and the 4 boundary states (Loading / Empty / Error / boundary) into `docs/specs/<task>.md`, then reply "go" to execute automatically.
  - **UI screenshot self-check and temporary-image isolation**: For L1/L2, take a screenshot or do a Preview self-check before submitting for Review (or list the Tokens reused); always output temporary debug screenshots to a directory ignored by `.gitignore` (e.g. `screenshots/_tmp/`).
  - **Delta proposals**: Ordinary business tasks must not silently change `docs/design-system.md`; when a Token truly needs changing, modify it on the branch as a Delta proposal marked `[DS-Update]`, and review it strictly at merge time.
- **Update the documentation conventions**: Add `docs/design-system.md` to the must-read docs before writing a Spec and doing UI development.
- **Update the directory guide**: Add `docs/design-system.md`.

#### 3. Sync the `/plan` shortcut command (if it exists)
Add one line to `plan.md`: when a change involves UI, also read `docs/design-system.md`, mark the design level (L0 / L1 / L2) at the end of the plan, clarify ambiguous points before freezing (undefined states, boundary data, acceptance criteria) and write them back into the Spec, and confirm whether a `[DS-Update]` Delta proposal is needed. Also: if the project has pre-commit / CI, add "changes to `docs/design-system.md` without a `[DS-Update]` proposal note" to the block list; if not, flag in your report that this should be added.

---

### [Optional] Reference visual designs / Figma information I provided
- Figma link / Node ID: (delete this line if none)
- Additional notes: (e.g. "follow the screenshot/Figma I just sent; the old corner-radius spec in the existing code should be retired")

Now start Step 1, the scan.

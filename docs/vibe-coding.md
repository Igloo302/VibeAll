In the daily routine of writing code with AI agents, most people have probably hit the same pitfall: at the start of a new conversation, the AI is clear-headed and its code is elegant; but by the 20th round, after crossing three modules, it starts forgetting early conventions, breaking B when changing A, and even going in circles on the same error.

The root cause is actually simple: **we are using a session-centered tool as if it were a "long-term all-purpose employee."**

On top of that, most mainstream Vibe Coding conventions in the community today take a purely engineering perspective -- they only care about "whether the code is stable," not "what the UI/interaction looks like," and they rely heavily on humans copying and pasting between multiple windows. For this reason, we refined and landed a complete app development engineering approach: **with "Filesystem as State" at its core, using three layers of `AGENTS.md` to hold the bottom line, front-loading a "Design Gate" to bridge the gap from Figma to code, and combining the `Superpowers` plugin, Git Worktree, and "manual/automatic dual-track dispatch" to lock a non-deterministic large model inside a deterministic development pipeline.**

Below is a full breakdown of the design thinking and implementation details of this approach.

## 1. Core mindset: treat the Session as "memory" and the filesystem as the "hard drive"

Most workflow collapses are essentially caused by context rot and rule multiplication. Our first architectural iron rule is to redefine the boundary of a Session:

- **A Session is disposable RAM**: the real hard boundary is drawn between "upstream definition (figuring out what to do)" and "downstream execution (writing code + blind review)." Once the upstream conversation has thoroughly worked through requirements and design and written the Spec to disk, downstream coding must cold-start with a clean context; as for purely mechanical wrap-up work like merging branches and cleaning up directories, just do it in the current session -- there is no need to dogmatically open a new window.

- **Repository files are the persistent Disk**: all cross-session memory, visual conventions, progress, and contracts are deposited into Markdown files in the Git repository. Handoffs between sessions **recognize only files, not chat history**.

- **Respect the "human supervisor" bandwidth**: agents can be copied and run in parallel without limit, but human review and decision bandwidth is finite. In day-to-day parallel development, keep the number of active Worktrees strictly **within 2-3**; steady progress is far more efficient than opening 8 windows at once and scrambling.

## 2. Overall architecture: three layers of `AGENTS.md` + `Design System` + `Superpowers`

We did not stuff all the rules into a single prompt of several hundred lines, nor did we hand-craft every role Prompt from scratch. Instead, we **decoupled responsibilities**:

```text
your-repo/
├── AGENTS.md                     # [Root layer] <100 lines: constitution, design gate, dual-track dispatch, foolproof guidance
├── frontend/AGENTS.md            # [Scope layer] frontend-specific tech stack, directory boundaries, and verification commands
├── daemon/AGENTS.md              # [Scope layer] backend-service-specific conventions and read-only data constraints
├── Makefile                      # Worktree one-command creation and cleanup scaffolding
├── .agents/commands/             # In-repo shortcut entry points: /plan, /handoff
└── docs/
    ├── architecture.md           # Global architecture snapshot (<150 lines, single source of truth)
    ├── design-system.md          # Minimal visual and component conventions (<100 lines, prevents style drift)
    ├── decisions.md              # Key architecture decision log (ADR)
    └── specs/                    # In-progress task Specs (moved to archive/ when done)
```

1. **Root `AGENTS.md` (always-on constitution layer)**: only rules that "all roles, in all directories, must follow unconditionally." It defines an **explicit four-level priority** (the human's current instruction > safety and data red lines > subdirectory `AGENTS.md` > root `AGENTS.md`), completely eliminating rule conflicts; it also sets safety red lines (such as forcing external local data to `mode=ro` read-only, strictly forbidding development directly on `main`, and desensitizing sensitive paths) and uniformly overrides the default document paths of Skills.

2. **Nested subdirectory `AGENTS.md` (module-local layer)**: pushed down by module, with real, executable `typecheck / lint / test` commands written in. Whichever directory the agent switches to, it loads only that module's conventions, avoiding both context pollution and wasting tokens re-running the full test suite.

3. **`Superpowers` plugin (generic SOP action layer)**: generic actions such as brainstorming, writing plans, Worktree isolation, Subagent coding and review, and wrap-up merging are all outsourced to a mature community Skill combination, triggered on demand, at zero wheel-reinvention cost.

## 3. Filling the Vibe Coding gap: front-load the "Design Gate"

For user-facing apps, writing the code first and tuning the UI and interaction afterwards is the most expensive kind of rework. We embedded design as a first-class citizen at the front of the pipeline, while likewise refusing to "over-design":

### 1. Design tier routing (L0 / L1 / L2)

- **L0 (no design needed)**: pure logic changes or small adjustments that fully reuse existing components; go straight to development.

- **L1 (code as prototype)**: animation, micro-interactions, gesture transitions. Drawing static images of these in Figma is both slow and unfaithful; instead, write the interaction logic clearly in the Spec, and during development tune by tapping through Preview / hot reload.

- **L2 (Figma visual gate)**: brand-new pages, complex information architecture, multi-form-factor adaptation; a Figma visual mockup must come first and be signed off by a human.

### 2. Plan and Design flow in the same session, with a clean cut once frozen

When discussing a plan, you inevitably talk a lot about entry points, experience, and interaction feel; forcibly splitting this into two sessions means re-explaining the context. The smoothest rhythm is in **the same planning session**: first talk the experience through -> while it is fresh, produce and tweak visuals directly via Figma MCP -> after sign-off, freeze the **final Figma Frame link / Node ID** and the **four states (Loading / Empty / Error / edge-case data)** that static images easily miss into `docs/specs/<task>.md` (only split into a separate design session when 5 or more complex pages are involved and the architecture changes substantially).

### 3. Use `docs/design-system.md` instead of an "eternal design session"

Figma's node-tree JSON eats context voraciously, and automatic compaction is lossy, easily blurring precise conventions like corner radii and font sizes. So we do not maintain a long-lived design session across requirements; instead, visual tokens, the inventory of existing reusable components, and default conventions for the four states are deposited into a minimal `docs/design-system.md`. Each new requirement opens a new session, cold-started from `design-system.md` + 1-2 finalized Figma benchmark pages -- faithful, with no drift.

## 4. Four hard engineering mechanisms for high stability

1. **Fast-Track (against overkill)**: anything that **touches < 3 files + involves no data-model/public-interface change** skips planning and Worktree entirely; just change it in place and get the tests passing. The threshold aligns with the break-even point of SDD: below this scale, the ritual cost of writing a Spec usually exceeds the rework it saves.

2. **Living-document Delta proposals and archive isolation (against ghosts of history)**: before planning, you must read `architecture.md`, `design-system.md`, and `decisions.md`. Discovering mid-coding that an architectural assumption was wrong is normal, so **a development branch may modify the architecture and design-system documents along with the branch in the form of incremental proposals (Deltas)** -- writing only the increment for this change with the reason noted, never silently rewriting; **at merge time, document Deltas get a strict review** and are signed off together with the code. After a task is merged, its Spec must be moved into `docs/specs/archive/`, and tool-level ignore rules must shield `archive/` by default (see the deterministic gate below), rather than relying only on textual constraints at the constitution layer.

3. **Reviewer Subagent with no covering for each other, and heterogeneous blind review for high-risk changes**: when dispatching a read-only Reviewer Subagent, **by default pass only the Spec and the `git diff`** (strictly never pass the main session's conversation history, to avoid being brainwashed by the Builder's narrative); but allow the Reviewer to **read-only search the callers of changed functions and core type definitions**, otherwise cross-module implicit coupling and breaking regressions simply cannot be reviewed, leaving only a false sense of security. When reporting, the Builder **must paste the P0/P1 defect list verbatim**, and completion is strictly forbidden until P0s are cleared to zero. High-risk changes involving underlying architecture, database Schema, or safety red lines trigger switching to a different vendor's model in an independent session for cross blind review.

4. **Tiered circuit breaker and contract handoff**: if a local detail of the Spec turns out to be off, pause to confirm and **change the Spec before changing the code**; if the architecture does not work out, or the same error resists 3 attempts, immediately trigger a **hard circuit breaker** -- stop coding, write the progress, the error paths already ruled out, and the blockers into the Spec's `## Handoff Notes`, then hand off to a new session.

### Model routing by domain density, not a one-size-fits-all cut by stage

"Strong model plans + cheap model codes" only holds in domains where conventions are explicit and frameworks are mature. The routing dimension changes to **task uncertainty and domain density**: for changes like core state machines, XR spatial interaction, concurrency, and native bridging -- full of SDK pitfalls and implicit state -- **use a strong model at the writing stage too**; underlying constraints that a Spec cannot enumerate cannot be left for a cheap model to improvise. Cheap models only take boilerplate code, test completion, simple UI assembly, and mechanical refactoring. When tallying the total cost, include circuit breakers, session restarts, and human firefighting -- a cheap model repeatedly stepping on mines in a high-density domain often costs more in total.

### Two steps, planning and wrap-up: clarify and converge

- **clarify (ask before freezing)**: before the Spec is frozen, the planning session must proactively ask about fuzzy points -- undefined behavior, boundary conditions, acceptance criteria -- and write the answers back into the Spec, rather than leaving ambiguity for the Builder to guess. Unclear requirements are the number-one source of rework; this step productizes the requirements interview.
- **converge (check for gaps after completion)**: after implementation is done, check the code item by item against the Spec: acceptance criteria, the four states, the task list -- anything missed? Gaps are appended as new tasks and fixed, rather than relying on visual smoke testing and luck. Eyes can only verify the interface and the happy path; converge covers spec completeness.

### Deterministic gate layer: sink soft rules into Hooks / CI

If all the mechanisms above live only in Markdown, they are essentially soft Prompt constraints -- as context grows, adherence inevitably decays. The v2.2 principle is: **any rule that can be scripted is sunk into the tool layer; text only governs what machines cannot check.**

- **pre-commit / CI interception**: modifications to protected documents (`architecture.md`, `design-system.md`) without a corresponding Delta proposal explanation are blocked outright; the same goes for direct changes on the `main` branch and plaintext secrets committed to the repo.
- **Tool-level ignore**: use the tool's ignore configuration (such as `.cursorignore` / `.claudeignore`) to shield `docs/specs/archive/` by default, rather than relying on a line in the constitution layer saying "strictly forbidden to read."
- **P0 clearance bound to machine checks**: the completion gate = `typecheck + lint + test` all green **and** Reviewer P0s cleared to zero. Machines first sweep away compile errors, type errors, and red tests; the Reviewer only reviews semantic and boundary issues that machines cannot check, without wasting blind-review budget on low-level errors.

## 5. From "foolproof" to "dual-track": manual-mode control + automatic-mode zero hauling

Any convention that requires developers to memorize a process eventually becomes decoration. We made three layers of experience upgrades at the operation level:

1. **Entry points and scaffolding foolproofing**: use `/plan` and `/handoff` under `.agents/commands/` to solve "how to fire the first shot" and "how to hand off when stuck"; use a `Makefile` to wrap Worktree creation, `.env` symlinks, and cleanup into `make wt` and `make clean-wt`.

2. **Next-Step Auto-Guide (the AI proactively pushes the human along)**: require the Agent, every time it completes a stage delivery, to append a `### Next steps` section at the end -- after coding, remind the human to do a **visual smoke test** in the Worktree (blocking before merge to prevent UI distortion); after merging, spit out the cleanup command and remind them to **immediately run `git rebase main` in the other parallel Worktrees**.

3. **Dual-track execution (manual mode / "auto-go" side by side)**: manually opening new sessions and copy-pasting prompts is essentially doing message routing for the system. After the `Plan` lands on disk, we provide an elegant fork:

    - **Option A (manual mode)**: suited to core architecture and complex exploratory tasks. Close the planning session, manually run `make wt` and open a new Builder session, keeping maximum control.

    - **Option B (automatic mode)**: suited to medium/small tasks with clear boundaries. Simply reply **"auto-go"** in the current planning session -- the main session immediately becomes a **pure dispatcher (strictly forbidden from writing business code itself)** and fully automatically completes `make wt` -> dispatching an independent Builder Subagent to code and test -> dispatching a read-only Reviewer Subagent for blind review -> if there are P0s, automatically dispatching fixes and re-review (**hard cap of at most 2 rounds**, to prevent burning tokens in the background). Zero hauling throughout; it only calls you when everything is green and needs your visual smoke test, or when a circuit breaker triggers and needs your decision. **Note (v2.2 downgrade label)**: automatic mode essentially relies on Prompt discipline to make a conversational session play the role of a state machine; over multiple rounds it easily decays, drifts, or falls into meaningless P0 haggling. It is positioned as an **optional heavy component**, not the default path; when you need automated batch runs, prefer scripts or native orchestration tools for deterministic dispatch, and do not let a conversational model manage process state itself.

Once the whole approach runs smoothly, the developer's daily rhythm is very light: type `/plan` to talk the experience through, sign off on Figma visuals when needed, then decide by task complexity whether to use manual mode yourself or reply "auto-go." The rest -- isolation, coding, self-checks, blind review, and wrap-up prompts -- all flows automatically through the pipeline. Humans can finally return to where they most belong: **steering direction, accepting the experience, and making key decisions**.

## 6. Applicability boundaries: which projects should not use this process

What this process saves is rework, not the bill; when a task's inherent rework rate is low, the ritual is pure negative return. Do not apply the full set in these four scenarios:

1. **0-to-1 prototypes with unvalidated direction / one-off scripts**: the core hypothesis has not run through yet; freezing a Spec and Figma is pouring concrete over the wrong direction. Validate first with a `[Spike]` or pure vibe.
2. **Tiny tools**: total code < 3000 lines or lifecycle < 1 month; the whole codebase fits in a single large context, and three layers of documents + Worktree + archive isolation is overkill.
3. **Strong sensory feedback and high-frequency fine-tuning**: XR spatial interaction feel, Shaders, animation curves, visual exploration -- these depend on a seconds-level "change-look-tune" loop; cold starts and review cycles will destroy creative flow.
4. **Day-to-day fixes and tweaks touching < 3 files**: take the Fast-Track; do not start the heavy ritual.

## 7. Retrospective table: use data to decide what to cut in the next version

For the next 15-20 tasks, record only four columns, and use real data rather than feel to decide the v2.3 cuts:

| Task | Scale (file count/type) | Full Spec used? | Circuit breakers | Real P0s caught by blind review |
| :--- | :--- | :--- | :--- | :--- |
| (example) |  |  |  |  |

How to read it: too low a Fast-Track share means the threshold is still too strict; frequent circuit breakers mean routing or Spec quality has a problem; if blind review goes a long time without catching real P0s, the review layer can be downgraded or cut.

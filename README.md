# VibeAll

VibeAll is a dispatch discipline for personal agents: a Router skill that teaches your assistant how to split work, brief it, send it out and verify what comes back, plus Worker skills that teach the agent doing the work how to plan, build, review and close out. It does not teach agents how to do the work well — specialist skills do that. It teaches them how to work.

Treat VibeAll as a **personal dotfiles workflow gearbox**: guardrails and dispatch habits for your machines, not a team-wide engineering standard and not a community product roadmap.
One author, several personal projects (apps, XR, desktop tools), several AI subscription pools. The flow has run in real projects, but the sample is exactly that. Team scenarios and multiple people editing one Spec are not validated.
## Install (5 minutes, no coding needed)

You need: an AI agent you already use (a personal assistant, or a
coding tool like Claude Code / Codex / Cursor), and Node 20+ for the
safety-check scripts. Check Node by running `node --version` in a
terminal; if it errors, install it from nodejs.org first.

### Which piece do you want?

- **You mostly chat with a personal assistant** and ask it to build
  things for you: install the **Router**. It plans, sends the work
  out, double-checks the result, and reports back in plain language.
- **You sit in a coding tool yourself**: install a **Worker** into
  your project. It adds checkpoints, safety checks, and slash
  commands like `/plan` and `/review`.
- Both together is the full setup, but either one works alone.

### Option A: Router (personal assistant)

Paste this into your assistant and let it install itself:

```text
Install VibeAll Router for yourself from https://github.com/Igloo302/VibeAll
Steps: 1) Clone or download the repo. 2) Copy its router/ folder into
your custom skills folder as vibeall-router (keep SKILL.md, references/,
and scripts/ together). 3) Verify node --version is 20+ and the three
scripts in scripts/ pass node --check. 4) Tell me in one sentence that
it is installed, and from now on use it whenever I ask you to build,
change, or plan something: plan first for my approval, send the heavy
work out, double-check the result mechanically, report in plain
language. Do not install anything into my projects without asking me
first, and only install the worker edition that matches the project.
```

### Option B: Worker (coding tool, per project)

Open your coding tool inside your project and paste this:

```text
Install the VibeAll worker edition that matches this project from
https://github.com/Igloo302/VibeAll
Steps: 1) Look at this project and tell me in one sentence which
edition fits: worker/ for coding, worker-pm/ for product planning,
worker-design/ for design. Wait for my yes. 2) Clone or download the
repo, copy that one folder into .agents/skills/, and copy its
commands/ files into .agents/commands/. Install only the confirmed
edition, nothing else. 3) Verify node --version is 20+ and its
scripts, if any, pass node --check. 4) Confirm the commands from
that edition's commands/ folder are available,
then stop. Do not change any of my existing files.
```

Then type `/plan` followed by what you want. Approve the plan, and it
builds with checkpoints and safety checks on.

### What you should see

- Before building: a short plan you approve (no plan, no build).
- During: quiet progress, questions only when a real choice is yours.
- After: what was done, how it was double-checked, and 1-3 things
  for you to try. If a check fails, it says so plainly and fixes it
  instead of claiming success.

### Removing it

Paste this to whichever agent installed it:

```text
Remove VibeAll completely. Steps: 1) Show me exactly what you are
about to delete (the vibeall-router skill folder, or the worker
folder under .agents/skills/ plus its command files under
.agents/commands/, any .vibeall/ folder it created, and the VibeAll
controlled route block in AGENTS.md if present) and wait for
my yes. 2) Delete only those. Do not touch my project files, my
other skills, or anything VibeAll did not create; if a file was
edited by me since install, ask before deleting it. 3) Confirm in
one sentence that it is gone and nothing else changed.
```

Prefer doing it yourself? Delete those same folders by hand. Either
way, your project files stay exactly as they were.

## Two editions: Router and Worker

- **Router** (`router/`): dispatch layer installed on a personal agent.
  Triage, briefs, dispatch, mechanical verification, plain-language
  reports. Cheap tokens, clean context.
- **Worker** (`worker/`): execution layer installed in the project the
  coding agent works on. Checkpoint, verify, state gates, blind review.
  Heavy token burn sinks here by design.

Each works alone; together they are the full form. The router never
re-reviews what the worker already reviewed.

## The problem

Most people use a personal assistant in one long conversation. That works until the task gets long: days of work, several threads of decisions, and no mechanism to split the conversation — so the user gets lost inside their own task, unsure what is done, what is waiting, and who decided what.

The endgame is one-shot: you say what you want, the result comes back, you confirm. Personal agents are not there yet. Until they can split, dispatch and verify on their own, that discipline has to live somewhere explicit. That is what VibeAll is — and when assistants absorb it as default behavior, VibeAll's job is done.

Long chats forget. At turn 20, across three modules, the model drops early constraints, fixes A and breaks B, and loops on the same error. Most workflow advice is written for engineers: it guards code stability and ignores what the UI actually looks like.

The core idea is one sentence: **the session is RAM, the filesystem is disk.** Upstream, clarify the requirement and freeze it into a Spec; downstream, execute against the file, not the chat. Design gates, blind review, and a circuit breaker close the rest of the gap.

## Positioning: a router, not an execution layer

VibeAll does not reinvent execution. Writing a Spec, running a review, isolating a worktree, TDD — call the mature skill or tool that already does it. VibeAll decides which route to take, how to grade the design gate, when to stop, and what acceptance means. Every reference ships a fallback that works when no mature skill is installed.

## Two modes

The same methodology, two ways to run it:

- **Mode A — standalone (worker alone).** The project has no mature spec/execution skill. VibeAll owns the whole flow: semantic triage → one alignment turn → escort execution **in the same session** (plan and build share one session) → single final check → smoke, silent archive, digest. **Cold start is recovery only** (context exhaustion or circuit breaker), not the normal path.
- **Mode B — middleware.** The project already runs GitHub Spec Kit, OpenSpec, or Superpowers. The host owns planning, scheduling, and review. VibeAll mounts at three hooks: inject acceptance criteria and frozen states into its plan, guard execution with the deterministic scripts, and tighten its review with the P0 rubric. It produces no second Spec, runs no second review round, and does not steal scheduling.

**Router dispatch mode** (personal assistant + worker) is different from Mode A: it separates a read-only plan job from the build job and cold-starts each worker from a Brief v2 envelope with only the approved plan brief and workspace path. That split is a dispatch-mode rule, not a standalone requirement.

`blindrun/.vibeall/core/scripts/detect.mjs` scans the project read-only and reports `mode`, `coverage`, `stack`, and git/worktree state.

## Triage and red lines

Do not open a Spec because a diff touched three files. Classify by semantics:

| Shape | Route |
| :--- | :--- |
| Micro-tweak (copy, color, spacing, no behavior) | Fast pass, no Spec |
| Logic task (behavior, data, API, unclear scope) | One-page Spec, one clarify turn |
| UI task (new screen, major layout) | Design Gate + freeze Loading / Empty / Error / boundary |
| Red-line touch (auth, payments, schema, CI, env, contract) | Full flow even for one line |

Four red lines hold in both modes: snapshot before change and pause on high risk; stop after the same error three times; verify added diff lines plus the P0 four types before delivery; never pass off "build green" as acceptance.

## Worker Skill (`worker/`)

- `worker/SKILL.md` — the worker router: mode detection, semantic triage, four red lines, script contract, on-demand pointers. Under 100 lines.
- `worker/references/` — four files loaded only when needed:
  - `standalone-flow.md` (Mode A: one-page Spec shell, blind review, optional worktree entry)
  - `middleware-hooks.md` (Mode B: three mount points, three principles)
  - `design-gate.md` (L0/L1/L2, four-state freeze, plain-language smoke list)
  - `gatekeeper-rubric.md` (P0 four types, anti-fake checklist, acceptance bar)
- `worker/templates/` — a minimal Spec shell and a root `AGENTS.md` routing block.

## 72-hour blindrun (`blindrun/`)

`blindrun/` is the isolated coding evaluation sandbox (manual drop-in observation rig): copy `.vibeall/` into a project, paste one route block into `AGENTS.md`, then watch whether the agent triggers the deterministic scripts **by itself** at the right moments. Writing lives independently in `worker-writing/`.

- One coding skill, four zero-dependency Node 20+ scripts: mode detection, snapshot before change, delivery fallback, and four-state gate.
- Checkpoint degrades by environment: git ref marker → file copy → host-rewind record only.
- `state-gate` quietly skips non-UI input and says so; a skip is never reported as a pass.
- 3 coding blindrun tasks and 4 criteria; installation and the full script reference are in [`blindrun/README.md`](./blindrun/README.md).

## Recommended combos

- **Superpowers** — general SOP action layer: brainstorming, planning, worktree isolation, sub-agent coding and review, wrap-up. Use it as the execution layer; VibeAll routes above it.
- **GitHub Spec Kit / OpenSpec** — Spec generation, structure, and archiving. If a project already runs one, do not stack a second Spec flow; VibeAll becomes Mode B.
- **Kiro** — IDE-shaped spec tool. If the user already works in Kiro, do not layer the whole flow; borrow the Design Gate, four states, and circuit breaker.

## Who it is for

Intermediate users who can install a skill, read a rough diff, or at least eyeball a UI. Complete beginners should wait for a platform to build this in. Experienced engineers likely have their own system; take the useful parts, such as the Design Gate and four-state freeze.

## Directory

- `router/` — dispatch layer for personal agents, domain-agnostic (v0.1).
- `worker/` — execution layer skill: router, four references, two templates, four scripts (`checkpoint`, `detect`, `state-gate`, `verify`).
- `worker-writing/` — writing edition with its three vault/prose scripts (`prose-lint`, `vault-index`, `vault-lint`).
- `worker-pm/` — PM worker edition: roadmap, spike, blind review.
- `worker-design/` — design worker edition: gate, four states, hierarchy.
- `blindrun/` — isolated coding evaluation sandbox: copyable `.vibeall/` distribution, route block, four scripts, observation protocol.
- `docs/` — long-form methodology notes: `vibe-coding.md`, `model-routing.md`, `vibe-pm.md`.
- `prompts/` — prompt suites for project setup and Vibe PM.

## When not to use it

Ritual has a cost. Skip the full flow for:

- unvalidated 0→1 prototypes and throwaway scripts — freezing a Spec cements a wrong direction;
- micro tools (under 3000 lines or a lifecycle under one month) — the repo fits in one context;
- high-sensory tuning (XR feel, shaders, animation curves) — it needs a second-level edit-look-adjust loop;
- everyday one-line fixes — take the fast pass.

## Version

v0.2.0 (2026-12-21). This revision is the redundancy audit: the skill was split into a router plus four role-specific references, the file-count threshold was replaced by semantic triage, Mode A/B were separated, and blindrun gained mode detection, checkpoint downgrade levels, and a quiet skip for non-UI gates.

MIT License. Take it and change it.

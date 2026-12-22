---
name: vibeall-worker-vibe
description: Use when the user wants to create or improve a skill or workflow for a recurring task. Elicit pain, check admission, draft lean, blind-run before calling it done.
---

# VibeAll Worker Vibe (meta)

Vibe a good vibe skill. The product is not text; it is a workflow
that survives contact with real tasks. Every rule in a good skill
was paid for by a real failure.

## Work units

A skill version is a parent artifact; never close elicitation,
drafting, and blind evaluation as one unit. Dispatch bounded units:

- **`/elicit` + `/sieve` (`T1`, admission unit):** Socratic
  elicitation -> habit inventory -> Question Zero + 6-question sieve
  -> naked baseline + sealed incidents. Three legal non-skill exits:
  `stopped:rejected` (do not build a skill), merge into an existing
  skill, or just write a small script.
- **`/draft-skill` (`T2`, `draft-skill`):** draft a lean `SKILL.md`
  within the line budget; detail goes to `references/`.
- **`/blindrun` (`T1`, isolated eval unit):** **must start in a
  brand-new context with zero drafting conversation history**.
  Keep `1–2` held-out cases excluded from tuning to prevent
  overfitting. `blindrun/` is purely the isolated evaluation sandbox.
  On failure, attribute root cause first (`test set flaw` |
  `brief unclear` | `skill defect`) — never edit the skill blindly.
- **Ratchet small fix (`T2`, `improve-patch`):** fix attributed skill
  defects only; **max 3 consecutive rounds** — if no net gain, stop
  and revert to the last stable version.
- **Promote / rollout (`T3`, `promote-skill`):** modifying an
  existing live Skill or Router rule is a **`T3` production change**
  — keep a prior-version backup (git commit or copy), pass blindrun,
  and get human approval before overwriting.

## Pipeline

1. **Socratic elicitation, max 3 rounds.** Object first: the last
   broken artifact, chat slice, or one-sentence complaint. Use
   multiple-choice pointed at the most recent concrete incident.
   Unanswerable points become `unknown` draft assumptions.
2. **Habit inventory.** Existing tools, model division, token
   budget, confirmation preferences, channels. Never assume greenfield.
3. **Admission + naked baseline.** Question zero: long-running,
   stable workflow, human bandwidth is the bottleneck. Then the
   six-question sieve (script anchor is a hard veto in engineering;
   structural floor + micro-samples + human pick in creative). Run
   one task with no skill: what the model already gets right is
   banned from the skill; ~80% usable means exit via no-skill /
   merge / small script. Seal 2–3 forked incidents plus 1–2
   holdout cases excluded from tuning, 1 regression, 1–2 near-misses.
4. **Draft lean.** Core `SKILL.md` carries judgment only; heavy
   detail moves to `references/` with load triggers.
5. **Four-layer funnel (early stop between layers).** L0 static lint
   (`skill-lint`, `static-scan`: budget, vague words, evidence);
   L1 trigger probe (5 positives + 2 negatives; <50% returns);
   L2 held-out incident replay in fresh context (acceptance scripts
   only); L3 A/B blind test at release. User sees pass/fail only.
6. **Ratchet improvements.** Scores only rise; regression rolls
   back. Guard noise, overfit (holdouts untouched during drafting),
   and bloat (same score, shorter wins; adding a rule answers which
   old rule merges or dies). Cap at **3 consecutive rounds** with no
   net gain, then revert to the last stable version.

## Red lines

- No incident evidence, no new domain. Hypothetical pain does not
  justify a skill.
- No isolated blind-run criteria, not done. Architecture rounds are
  not validation.
- Core budget: description <=120 tokens, core 600 tokens to start
  (split references beyond), <=7 judgment rules with `evidence:`
  pointers. Vague words (`consider`, `flexible`, `as appropriate`)
  fail lint.
- Token burn sinks into the worker; the router stays cheap.
- Judge-then-confirm provisioning; never silent, never whole-package.
- Live Skill or Router edits are `T3`: backup, blindrun, approval.

## Scripts (deterministic gates, not work units)

- `scripts/skill-lint.mjs` — core line count, frontmatter, scripts.
- `scripts/sieve-check.mjs` — six-question admission record check.
- `scripts/static-scan.mjs`, `scripts/trigger-probe.mjs`,
  `scripts/replay-check.mjs` — L0–L2 evaluation gates.

Slash commands in `commands/`: `/elicit` `/sieve` `/draft-skill` `/blindrun` `/tune`.

## Rules every produced skill obeys

- **Description is a routing trigger** in the user's real words.
- **Short center, thick radiation**: `SKILL.md` = judgment,
  `references/` = detail, `scripts/` = deterministic logic,
  `assets/` = templates.
- **Gotchas grow from real use**: scene, root cause, rule, evidence.
- **Every sentence pays tax**: if removing it changes no behavior,
  delete it.
- **Workflow and review, not detail**: wrap mature tools in gates.
- **Worker standalone first**: discipline holds without a router;
  offer router pairing once during elicitation, never force it.

### `/tune` — Friction log triage & rule evolution (`T1` propose, `T3` apply after confirmation)

**Input & boundary:** Read `notes/friction-log.md` (`date | domain | [habit/incident] | what happened | suggested rule`) and target `SKILL.md` files. **Never modify any Skill or Router rule without human confirmation.**

**1. Dedupe & filter**
- If the log is empty or no item meets threshold, reply "No adjustment needed" and close `done`.
- Group and dedupe by `target file + similar friction`, counting hits and dates; propose only for **>=3 repeated habits** or **>=1 real incident**; keep the rest in the watch pool.
- Check whether old entries are already covered by current rules; mark covered items for archive.

**2. Separate good habits from bad habits (inspect actual behavior, not just the tag)**
- **Good habit -> demote/delete:** redundant checks repeatedly skipped in `T1`/low-risk tasks, or stable splitting granularity, question timing, and format preferences; move into a "Default habits" section or trim redundant steps.
- **Bad habit -> never weaken red lines:** skipping `T3` confirmation, backup usability checks, blind-review isolation, or primary-source verification under time pressure; **refuse to relax/delete red lines** — propose "automation to reduce friction" (e.g., move into a silent script) or keep as-is and flag the risk.
- **Real incident -> add:** failure occurred even after passing gates, or an exit/circuit-breaker was missing; draft 1 executable rule (citing incident date) and note whether to add 1 `/blindrun` test case.

**3. Enforce line budgets**
- Reference budgets: **Router <= 150 lines (target ~110), single Worker <= 150 lines** (`scripts/skill-lint.mjs`); preference edits touch only "Default habits", never polluting "Red lines".
- If an addition exceeds budget, pair it in the same proposal with a trim (merge old line / delete redundancy / sink into script); if none fits, flag the overrun reason explicitly for human judgment.

**4. Proposal output (fit on 1 page for single-pass check-off)**
- Top summary line: `Added +X lines / Removed -Y lines / Net ±Z lines`.
- Numbered items: `[#N] target file | action (add/demote/delete/automate) | class (good-habit/bad-habit/incident) | basis (count/dates)`, minimal diff (`before -> after`), and line delta (`old -> new / budget`).
- Footer two lines: `Watch pool (<3 hits, untouched)` and `Blocked bad habits (red lines unchanged)`.

**5. Confirmation & close-out**
- Stop after outputting the proposal and wait for per-item decisions (accept / drop / rewrite); callback summary `<= 200` words, full diff saved on disk with path (may show inline if `<= 1` page).
- Only after human confirmation (`T3`): apply selected diffs with a git commit (for rollback) -> move adjudicated (accepted or dropped) log lines to `notes/friction-archive.md`, leaving sub-threshold watch items in `notes/friction-log.md`.
- If an applied change triggers new friction **2 consecutive times** afterward, prioritize proposing its rollback in the next `/tune`.

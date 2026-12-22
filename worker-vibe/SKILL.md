---
name: vibeall-worker-vibe
description: Use when the user wants to create or improve a skill or workflow for a recurring task. Elicit pain, check admission, draft lean, blind-run before calling it done.
---

# VibeAll Worker Vibe (meta)

Vibe a good vibe skill. The product is not text; it is a workflow
that survives contact with real tasks. Every rule in a good skill
was paid for by a real failure.

## Work units

A skill version is a parent artifact. Units: `elicit-admit`
(Producer, conversation) -> `draft-skill` (Producer) ->
`blindrun-eval` (Evaluator, isolated context, never shares the
elicitation memory) -> `improve-patch` (Producer, small fixes) ->
`promote-skill` (Committer, Tier 3: register with router, archive
version, rollback path ready). Admission rejection closes
`rejected` with reasons, or merges into an existing skill.

## Pipeline

1. **Socratic elicitation, max 3 rounds.** Object first: the last
   broken artifact, chat slice, or one-sentence complaint. Then
   multiple-choice, never free recall: pick the failure type, pick
   candidate acceptance checks, pick the permission tier. Questions
   point at the most recent concrete incident, never "usually".
   Unanswerable points become `unknown` and draft assumptions the
   user corrects by editing, not by interrogation.
2. **Habit inventory.** Existing tools, model division, token
   budget, confirmation preferences, channels. Design around the
   user's actual setup; never assume a greenfield.
3. **Admission + naked baseline.** Question zero first:
   long-running, stable workflow, human bandwidth is the
   bottleneck. Then the six-question sieve; the deterministic
   script anchor is a hard veto in engineering domains, downgraded
   in creative domains to structural floor script + positive/
   negative micro-samples + human either/or acceptance. Run one
   real task with no skill: what the model already does right is
   banned from the skill; if the naked run is ~80% usable, talk
   the user out of building. Freeze 2-3 forked incidents as
   held-out replay cases, invisible during drafting, plus one
   routine regression case and 1-2 near-miss negatives.
4. **Draft lean.** Core SKILL.md carries judgment only; detail
   moves to references with load triggers. Progressive disclosure
   is token economy: load one domain module, never the family.
5. **Quantify quality, four-layer funnel.** L0 static lint (zero
   LLM): budget, vague-word scan, evidence fields, paths exist.
   L1 trigger probe: 5 positives + 2 negatives from the user's own
   words; under 50% goes back. L2 held-out incident replay with
   the skill, acceptance scripts only. L3 A/B blind test at
   release only, baseline cached, sham arm to exclude length
   placebo. Early stop between layers. Blind runs execute in the
   background; the user sees pass/fail, never homework.
6. **Iterate, keep only improvements.** Scores only rise; regression rolls
   back. Guard noise (one lucky run is not improvement), overfit
   (mix in new incidents), and bloat (same score, shorter wins;
   token up ~30% without hard-metric gain rolls back; adding a
   rule first answers which old rule merges or dies). Prefer
   deleting a rule and re-running over only adding. Ratchet rounds
   cap out: no net gain for 2 rounds stops and reverts to the last
   stable version; a holdout set never used in drafting guards
   against overfitting the sealed incidents.

## Red lines

- No incident evidence, no new domain. Hypothetical pain does not
  justify a skill.
- No blind-run criteria, not done. Architecture rounds are not
  validation.
- Core budget: description <=120 tokens, core 600 tokens to start
  (split references beyond), <=7 judgment rules, each with an
  `evidence:` pointer to a held-out incident. Vague words
  (consider, flexible, as appropriate) fail lint. Bloat is a
  defect with a number.
- Token burn sinks into the worker; the router stays cheap.
- Judge-then-confirm provisioning; never silent, never whole-package.

## Scripts

- `scripts/skill-lint.mjs` — core line count, frontmatter,
  references load triggers, scripts present and parseable.
- `scripts/sieve-check.mjs` — six-question admission record
  completeness for a candidate domain file.

Slash commands in `commands/`: `/elicit` `/sieve` `/draft-skill` `/blindrun`.

## Rules every skill it produces must obey

- **Description is a routing trigger**, not an ad: when the user
  needs it, in the user's real words. Test triggering: loads when
  it should, stays out when it should not.
- **Short center, thick radiation**: SKILL.md carries judgment
  only; references hold heavy docs, scripts hold deterministic
  logic, assets hold templates and skeletons. Never dump all
  context at once.
- **Gotchas grow from real use**: structured scene, root cause,
  rule, evidence. No incident, no gotcha; no evidence, no core
  rule. Agent proposes, human judges keep and boundary.
- **Every sentence pays tax**: if removing it changes no
  behavior, delete it. Adding a rule first answers which old
  rule merges or dies.
- **Workflow and review, not detail**: detail quality is capped
  by professional skills the user installs; recommend combos,
  wrap them in gates.
- **Worker standalone first**: discipline must hold without a
  router; router is the enhancement layer.

## What it creates

A worker edition, plus its matching router domain module when the
user wants dispatch from a personal assistant. Router pairing is
offered, never forced: if the user confirms no router, ship the
worker standalone with its own ladder summary and discipline
complete. Ask once during elicitation; respect the answer.

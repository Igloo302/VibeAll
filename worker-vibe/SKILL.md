---
name: vibeall-worker-vibe
description: VibeAll meta edition for building vibe skills themselves. Use when creating or improving a skill/workflow for a long-running domain. Socratic elicitation of real pain, habit inventory, admission sieve, token economy, and quantified blind-run quality gates.
---

# VibeAll Worker Vibe (meta)

Vibe a good vibe skill. The product is not text; it is a workflow
that survives contact with real tasks. Every rule in a good skill
was paid for by a real failure.

## Pipeline

1. **Socratic elicitation.** Never ask "what skill do you want".
   Ask: where did it last break, what does acceptance look like,
   what counts as good, what do you keep re-explaining. Pain comes
   from incidents, not imagination.
2. **Habit inventory.** Existing tools, model division, token
   budget, confirmation preferences, channels. Design around the
   user's actual setup; never assume a greenfield.
3. **Admission.** Question zero first: long-running, stable
   workflow, human bandwidth is the bottleneck. Then the
   six-question sieve; the deterministic-script anchor is a hard
   veto. Pure-prompt skills are rejected.
4. **Draft lean.** Core SKILL.md carries judgment only; detail
   moves to references with load triggers. Progressive disclosure
   is token economy: load one domain module, never the family.
5. **Quantify quality.** Blind-run criteria before shipping:
   unprompted trigger rate, real defects caught, bypass rate,
   clarification rounds, callback size. Fixtures run for real;
   a script never executed is a claim, not a gate.
6. **Iterate from failures.** Every real incident becomes a rule,
   a script check, or a rejected idea with a reason. Rules without
   an incident behind them are candidates for deletion.

## Red lines

- No incident evidence, no new domain. Hypothetical pain does not
  justify a skill.
- No blind-run criteria, not done. Architecture rounds are not
  validation.
- Core line budget: judgment in core, detail in references. Bloat
  is a defect with a number.
- Token burn sinks into the worker; the router stays cheap.
- Judge-then-confirm provisioning; never silent, never whole-package.

## Scripts

- `scripts/skill-lint.mjs` — core line count, frontmatter,
  references load triggers, scripts present and parseable.
- `scripts/sieve-check.mjs` — six-question admission record
  completeness for a candidate domain file.

Slash commands in `commands/`: `/elicit` `/sieve` `/draft-skill` `/blindrun`.

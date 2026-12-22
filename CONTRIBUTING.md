# Contributing to VibeAll

VibeAll grows from real use. Three ways in, lowest barrier first.

## 1. Share a gotcha (one incident is enough)

Hit a pit while using VibeAll? Add one JSON file under `gotchas/`
following `gotchas/README.md`: scene, root cause, rule, evidence.
Status `candidate`. A maintainer judges keep and boundary.
No incident, no gotcha - imagined failures do not count.

## 2. Share a combo

Which professional skills pair well with a worker domain, tested
in your real project? Add it under `community/combos/` with what
you used, what it produced, and where it failed. Curated and
explained beats a long list.

## 3. Share a worker domain

Build it with worker-vibe (`/elicit` first). Admission gates:

- Question zero: long-running, stable workflow, human bandwidth
  is the bottleneck. One-shot tasks are rejected.
- Six-question sieve: trigger, inputs, gate, output landing,
  upgrade rule, at least one deterministic script or hard gate.
- Blind-run evidence: real tasks, trigger rate, defects caught.
  No blind-run data, no merge.
- Description is a routing trigger in user words. Short center,
  thick radiation. Gotchas from real use only.

Put it under `community/workers/<domain>/` with a README covering
problem, scene, inputs, outputs, typical prompt, real case, known
failures, install steps. Maintainers promote proven domains to
the core suite.

## Rules for every contribution

Workflow and review, not detail capability. Every sentence pays
context tax. Plain words. English first.

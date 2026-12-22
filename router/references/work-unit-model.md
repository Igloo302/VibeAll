# Work unit model

Two layers, never conflated:

- **Artifact / Case** (parent): lives days to weeks. A feature, a
  post, a skill version, an incident. Tracked, never dispatched.
- **Work Unit / Job** (atomic): the only thing the router
  dispatches and closes. Bounded, independently accepted, closed.

## Five archetypes

1. Sensor — read-only patrol/incremental pull (radar, ops-check).
2. Producer — draft/build in isolation (plan, build, sample).
3. Evaluator — independent blind check, isolated context
   (review, critique, verify, blindrun).
4. Committer — shared-state or outward write (merge, publish,
   canon-commit, promote-skill). Always Tier 3 human gate.
5. Learner — async review and rule reflux (retro, post-review).

Script gates (lint/verify/check) are not work units; they are
deterministic gates inside a unit.

## State machine

drafted -> ready -> running -> gated(script|eval|human) -> closed
Rework edge: gated reject -> running, attempt <= max_attempts,
beyond that closed:escalated.
waiting_external requires owner + wake_at; no ownerless zombies.

Legal terminal states: done | rejected | inconclusive |
superseded | rolled_back | escalated. Done is not the only exit;
evidence-insufficient closes inconclusive, never fabricated.

## Four gate types

Script (deterministic, ~zero cost), Eval (isolated heterogeneous
model), Human (scarce attention), Budget/Time (attempts, search
hops, T+N wake). Every brief declares its gate_plan upfront.

## Three axes, never conflated

- risk_tier T1 read / T2 isolated-reversible write / T3
  irreversible or shared-state write. Universal.
- depth (research fast/compare/deep) and fidelity (design
  L0/L1/L2) stay inside their domains.

## Brief v2 envelope

Core fields, machine-checkable: unit_id, parent_id, domain,
unit_type, risk_tier, goal, input_refs, boundary
(allowed_writes/forbidden), done_when, gate_plan, budget
(max_attempts), return_contract (format, summary_max_words,
artifact_out_dir). Domain extension `domain_ext` hard-capped at
4 fields per domain.

Control plane vs data plane: the <=200-word callback is the
envelope summary only (status, artifact_ref, receipt_ref,
gate_needed, next_owner). Full evidence lands in
artifact_out_dir, referenced by URI.

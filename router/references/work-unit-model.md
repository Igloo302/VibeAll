# Work unit model

Two layers, never conflated:

- **Artifact / Case** (parent): lives days to weeks. A feature, a
  PRD, an article, a post, a skill version, an incident. Linked by
  parent ID, never dispatched or closed as one job.
- **Work Unit / Job** (atomic): the only thing the router
  dispatches, verifies, and closes. Bounded, independently accepted,
  closed.

## Five archetypes

1. Sensor — read-only patrol/incremental pull (radar, ops-check).
2. Producer — draft/build in isolation (plan, build, sample).
3. Evaluator — independent blind check, isolated context
   (review, critique, verify, blindrun).
4. Committer — shared-state or outward write (merge, publish,
   canon-commit, promote-skill). Always `T3` human gate.
5. Learner — async review and rule reflux (retro, post-review).

Script gates (`lint / check / verify / state-gate / detect /
checkpoint`) are deterministic gates inside a unit, not LLM work
units.

## Four-state model

- `doing`: active execution.
- `waiting`: waiting on external input or a delayed trigger; **must
  record `waiting_for` (who/what condition) + `next_check_date`
  (`YYYY-MM-DD`)**. Missing either creates a zombie and is flagged
  by `session-check.mjs`.
- `done`: passed declared gates and completed close-out.
- `stopped:<reason>`: legal non-`done` close; **must state a
  one-line reason** (`rejected`, `inconclusive`, `superseded`,
  `rolled_back`, `escalated`).

Rework edge: gate rejection loops back to `doing` up to
`max_attempts` (default **2**); beyond that, close
`stopped:escalated`. `done` is not the only exit — evidence-insufficient
research closes `stopped:inconclusive`, never fabricated.

## Four gate types

Script (deterministic, ~zero cost), Eval (isolated heterogeneous
model), Human (scarce attention), Budget/Time (attempts, search
hops, T+N check date). Every brief declares its `gate_plan` upfront.

## Three 3-level scales, never conflated

- **Permission tier (`T1 / T2 / T3`, global):** `T1` read-only /
  `T2` isolated-reversible write / `T3` irreversible or shared-state
  write (mandatory human confirmation).
- **Depth:** research only (`quick / compare / deep`).
- **Fidelity:** design only (`L0 / L1 / L2`).

## Brief v2 envelope

Core fields, machine-checkable: `unit_id`, `parent_id`, `domain`,
`unit_type`, `risk_tier`, `goal`, `input_refs`, `boundary`
(`allowed_writes`/`forbidden`), `done_when`, `gate_plan`, `budget`
(`max_attempts`), `return_contract` (`format`, `summary_max_words`,
`artifact_out_dir`). Domain extension `domain_ext` hard-capped at
4 fields per domain.

Control plane vs data plane: the `<= 200`-word callback is the
envelope summary only (`status`, `artifact_ref`, `receipt_ref`,
`gate_needed`, `next_owner`). Full evidence lands in
`artifact_out_dir`, referenced by path/URI.

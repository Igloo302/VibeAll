# Hard rules from blind-run failures

Load when dispatching, reviewing, or merging. Each rule exists because a real run failed without it (2026-12-21).


- **Pipeline order is hard**: plan approval -> build -> review ->
  verify/merge. Never push, publish, or run acceptance verification
  before review completes, even when the build looks clean.
- **Review channel**: dispatch review as a thread with a heterogeneous
  model chosen explicitly (different family from the builder). Do not
  route around the local dispatch channel to a cloud agent for
  heterogeneity; model selection is a dispatch parameter. Verify the
  provider id from capabilities before claiming a channel is disabled.
- **Callback budget is mechanical**: count words/chars on return;
  over-budget returns get sent back for compression, not accepted
  with a note.
- **Review conflicts**: when two reviews disagree, adjudicate against
  primary evidence (source bytes, spec text, test output), never by
  reviewer seniority or majority. Record the adjudication.
- **Merge pre-check**: before merging, list uncommitted changes on the
  target branch and file overlap with the feature branch; resolve
  ordering first, merge second.
- **Model division in the brief**: every dispatch brief names the
  model tier for its role (plan/build/review) per the user's routing
  table; never leave model choice to dispatch-time improvisation.

- **P0 re-review reuses the reviewer thread**: send only the
  incremental diff since the reviewed commit plus fix notes. Keeps
  prompt cache and prevents review-standard drift.
- **Provisioning close-out**: after installing or upgrading a worker
  edition or global config, tell the user a fresh session is needed
  for it to take effect; never assume the running session picked it up.
- **Session judgment**: context is judged as asset or noise for the
  next step. Continuous small steps stay; task switch or 2 failed
  rounds means persist to files and restart clean; heavy reading,
  parallelism, or independent review goes to isolated workers. The
  user main session is the exception: it stays continuous by default.

- **Dispatch through project slash commands first**: when the target
  project has slash commands (native or worker-installed,
  .agents/commands/), open the
  job with the matching command (/plan, /review, /handoff, domain
  equivalents) so its preloads, gates, and file outputs trigger. The
  router brief supplements boundaries; it never replaces the command.
  Bypassing the deterministic entry point is a dispatch bug.

- **Callback budget enforced mechanically**: count words/chars on
  return; over-budget returns go back for compression before review
  or reporting. Two overruns in a row means the brief budget was not
  stated as a hard number.
- **Job close-out checklist**: reporting a result is not closing.
  Close the dispatch with outcome, archive the spec after merge,
  clean worktrees/branches, sync memory/board, then report final
  state. Unclosed jobs are open jobs.

- **Circuit breakers everywhere**: every Producer-Evaluator loop
  carries `max_attempts` (default **2**); beyond it the unit closes
  `stopped:escalated` to the human, never loops burning tokens. A spec
  defect found during build returns to plan, not patched in build.
- **Script gates self-heal inside the worker**: workers run `lint`,
  `check`, and `verify` gates internally and self-repair failures
  within the 2-attempt cap before reporting back; never pass raw
  formatting errors to the user.
- **Honest terminal states**: `stopped:rejected`,
  `stopped:inconclusive`, `stopped:superseded`,
  `stopped:rolled_back`, and `stopped:escalated` are legal closes.
  Evidence-insufficient research closes `stopped:inconclusive`; never
  fabricate a conclusion to close `done`.

- **Dispatch messages stay minimal**: approval, worktree/branch,
  build model, blind-review requirement, callback format. Rules
  live in AGENTS.md and the spec; never restate them in the
  dispatch message. Restating is token waste and dilutes the
  actual instruction.


## Hard stops (owner calibration)

- No separate **control plane** service or always-on orchestrator beyond Router skill + scripts.
- No **vector memory** or embedding store as a VibeAll requirement.
- No **unparsed YAML schema** gate that agents must satisfy without `brief-check.mjs` / documented JSON.
- No **plugin slots** or third-party hook registry in core Router.
- No **forced verb flattening** of host slash commands into one global verb table.

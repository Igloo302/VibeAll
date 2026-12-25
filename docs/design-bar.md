# Design bar — admitting a new VibeAll skill

Internal maintainer document. Not loaded by agents at runtime; it exists to stop
the skill family from quietly becoming a bot family. Every candidate skill must
answer six questions before it enters the repo. One hard veto, five required
answers.

## Evidence two tiers

Every rule in this document is either **evidenced** or `[provisional]`;
unlabeled rules are a defect caught by `worker-vibe/scripts/static-scan.mjs`.

- **Evidenced (Tier 1)** — `gotcha:2026-12-21-whole-package-install` links a
  real incident recorded in `gotchas/`; every Tier 1 rule links its gotcha id
  (`gotcha:<id>` or `gotchas/<YYYY-MM-DD-<slug>>.json`). Only Tier 1 rules may land in core
  SKILL.md files or become hard gates. Current active gotchas:
  `gotcha:2026-12-21-plan-step-missing`, `gotcha:2026-12-21-review-skipped`,
  `gotcha:2026-12-21-verify-false-green`,
  `gotcha:2026-12-21-whole-package-install`,
  `gotcha:2026-12-22-dispatch-verbosity`,
  `gotcha:2026-12-21-slash-commands-dropped`.
- **Provisional (Tier 2)** `[provisional]` — design judgment or hypothesis
  with no incident record yet. Provisional rules are proposals; they do not
  enter the core as hard gates and are reported separately by static-scan.

**Blind-run promotion rule:** a provisional rule is promoted to evidenced
only after a real blind-run incident: the agent drafts a gotcha JSON
(`scene`, `root_cause`, `rule`, `evidence`, `replay`), a human judges
keep/boundary and sets `status: active`, the rule links that gotcha id,
and rule changes replay against sealed incidents (catch the old pit, do
not break normal tasks, or roll back). No incident, no promotion; delete
the rule instead of keeping it as folklore.

## The six questions

1. **Trigger** `[provisional]` — What exact user intent or project state activates it? A skill
   without a crisp trigger cannot be routed to and will fire at random or never.
2. **Input files** `[provisional]` — Which files does it read, and are they files the project
   already has (not a new state file the user must maintain by hand)?
3. **Gate** `[provisional]` — What check decides pass/fail, and what happens on fail
   (stop, repair loop with a cap, escalate to the user)?
4. **Output landing** `[provisional]` — Where does the result land: which file, diff, or
   user-visible receipt? "The agent will handle it" is not a landing.
5. **Upgrade rule** (soft) `[provisional]` — How do installed copies get updated without
   overwriting user edits? May be left undefined at admission, but must be
   marked as such in the manifest; it is not a hard veto.
6. **Deterministic anchor (hard veto)** `[provisional]` — Does it ship at least one
   zero-dependency script or hard gate that mechanically verifies something?
   A pure-prompt skill — persona plus workflow text, no script — is rejected
   outright. Prompt-only roles are how a skill family becomes a bot family.

## Why this exists

Models are generic and stateless; persona, memory, workflow, and heartbeat are
all external configuration. A resident bot is that configuration pre-packaged
with a name. VibeAll deliberately ships the configuration without the bot:
one agent, on-demand roles. The six questions keep every addition honest
about which part is mechanism and which part is theatre.

## Frozen until blind-run data (2026-12-21) `[provisional]`

From the Orca multi-bot review, these were judged and deliberately NOT built
before the 72-hour blind run, to keep its variables clean:

- Session-start ritual + hand-maintained INBOX (rejected: solo creators are
  their own inbox; revisit only with an explicit background patrol).
- Isolation-trigger rules in SKILL.md (deferred: review isolation already
  exists; worktree triggers and untrusted-input isolation need blind-run
  evidence of missed triggers first).
- OOBE questions about team/inbox (rejected: a skill has no heartbeat
  process; detect objective input sources instead, later).
- "No bots" positioning on the README first screen (deferred: target users
  do not know the thing being opposed; first screen is for user pain).

Post-blind-run candidates: read-only tool scoping for the blind reviewer,
machine-maintained .vibeall/state.json resume state, silence-on-green
receipts from the scripts.

## Router single-entry provisioning (proposed 2026-12-21, under review) `[provisional]`

Larry proposal: the Router is the only thing a user installs. It scans
the target project, judges domain and existing setup, and provisions the
matching worker skill into the project (.vibeall/ + AGENTS.md route
block) so cold-start workers load it automatically. Upgrades are
applied by the Router with a diff report. Worker skills ship inside the
Router package and are not listed separately. This absorbs the planned
no-model init tool into the Router.

Invariants that must hold if adopted:
- Token burn sinks into the worker; provisioning judgment reads file
  facts (detect script output), not source code in the router session.
- Injection is checkpoint-first, reversible, and never overwrites user
  modifications by default.
- Each edition still works alone; provisioning is convenience, not a
  hard dependency.

Open questions sent to Gemini + DeepSeek review 2026-12-21: injection
timing (silent vs explicit confirm), multi-router conflicts, version
coupling cost, packaging on skills.sh, and whether deciding before the
blind runs is premature.

Review outcome (Gemini + DeepSeek, 2026-12-21): provisioning capability
adopted in principle; three corrections locked.
- Worker still listed independently (single repo, dual entry): most
  target users live in coding tools, not a PA; router provisioning is
  the PA path, not the only path. Bundled templates use non-discoverable
  suffixes under assets/ to avoid skills.sh auto-discovery pollution.
- No silent injection: explicit one-sentence confirm merged into the
  first dispatch confirmation; controlled comment block only;
  provision script owns atomic install/uninstall, manifest with
  router-id + worker_version + contract_version, monotonic upgrade only
  (never downgrade, never overwrite user-modified core files), and a
  local-only exclude option for shared/team repos.
- Timing: freeze the contract on paper now (manifest fields, detect /
  provision status enums, detect JSON capped ~1.5KB, router reads zero
  source lines); build provisioning only after both blind runs pass.

Contract freeze (2026-12-21, Larry approved): manifest carries
worker_version, contract_version "1", managed_by, router_id,
injected_at (null until provisioned). Detect output is facts-only JSON
capped ~1.5KB; router reads zero source lines. Provision status enums:
FRESH / CLEAN_UPGRADE / USER_MODIFIED_SKIP / NEWER_EXISTS. Provisioning
implementation waits for both blind runs.

Provisioning scope rule (evidenced, `gotcha:2026-12-21-whole-package-install`,
`gotchas/2026-12-21-whole-package-install.json`):
provision only the domain(s) the project actually is. A coding project
gets the coding worker only — no writing skill, no vault scripts, no
writing route-block section. Whole-package injection is a bug: unused
domains pollute triggers, manifest, and user trust. Provisioning is judge-then-confirm: detect facts judge the domain set,
the user confirms exactly what will be installed in one sentence
before any write, then only the confirmed domain(s) are installed.
No silent install, no whole-package install, even when obvious.

Worker installs include slash commands (/plan, /review, /handoff)
into the project .agents/commands/ — deterministic entry points are
part of the worker edition, standalone or provisioned (evidenced,
`gotcha:2026-12-21-slash-commands-dropped`,
`gotchas/2026-12-21-slash-commands-dropped.json`: dropping them in the
v0.2.0 slimming was an error, Larry 2026-12-21).

## Question zero: is it long-running?

Vibe is never one-shot. A domain qualifies only when all three hold:

1. **Long-running** `[provisional]`: the work spans many sessions; state must land
   on disk because the next round continues from it.
2. **Needs a stable workflow** `[provisional]`: repeatable steps with acceptance
   points, not a single generation.
3. **Human bandwidth is the bottleneck** `[provisional]`: output quality suffers
   because one person cannot hold the whole process in mind —
   checks get skipped, context gets lost, errors go silent.

One-shot tasks need no skill, no gates, no discipline; a prompt
suffices. If a candidate domain fails question zero, reject it
before the six-question sieve. Every VibeAll mechanism (spec,
checkpoint, blind review, index backfill, review loop) exists
because there is a next round.

## Architecture principles (2026-12-22)

**Worker is the product, router is the enhancement layer.** `[provisional]` Users
come in three shapes: PA only (router provisions worker), coding
tool only (worker standalone, the largest audience), or both
uncoordinated. Every discipline must first pass "does this hold
when the worker is used alone"; only then does it enter the
worker. Router adds dispatch, verification, and cross-domain
scheduling on top. Discipline that lives only in the router
abandons the standalone majority.

**VibeAll pairs with an Agent Board MCP channel.** `[provisional]` VibeAll owns
discipline (work units, brief contract, gates, close-out); the
board owns transport (registry, dispatch queue, state
normalization, approval tray, audit). Router dispatches Brief v2
units over MCP, workers return state and receipts, Tier 3
decisions land in the pending tray, waiting_external owner/wake
is board-native. The board is the L2 pipeline carrier, never a
hard dependency: L0/L1 users run without it.

**Vibe owns workflow and review, never detail capability.** `[provisional]` The
suite governs key workflows (units, order, gates) and review
mechanisms (blind review, verification, circuit breakers). Domain
detail quality — how to write the PRD, typeset the page, tune the
parameter — is capped by the professional skills the user installs
themselves. VibeAll recommends combos and wraps them in workflow
and review; it never competes with professional skills on detail.
Worker content stays lean: workflow and review in the core, detail
outsourced to professional skills or on-demand references.

**AGENTS.md bloat is a failure mode, governed like skill bloat.** `[provisional]`
Rules only grow, long-session instructions dilute and contradict.
Core files carry judgment only, detail lives in references with
load triggers; VibeAll writes only its own controlled comment
block, never appends prose into user files; adding a rule first
answers which old rule merges or dies, same score picks shorter;
static scan enforces the token budget mechanically.

**Gotchas grow from use, never from imagination.** (Evidenced rules;
see "Evidence two tiers" above for the promotion rule and gotcha ids.)
The highest value content in a skill is the failure list, and it only
counts when it comes from a real incident the user hit while using it.
Each gotcha is structured: scene, root cause, rule, evidence
link. A rule without incident evidence is `[provisional]` and does not
enter the core. The agent collects evidence, proposes the gotcha, and
maintains the long tail; the human judges whether it is worth keeping,
where the boundary sits, and which failures become gotchas.
Rule changes replay against sealed incidents before landing:
catch the old pit, do not break normal tasks, or roll back.
Every sentence pays context tax `[provisional]`; if removing it changes no
behavior, delete it.

**Scaffolding, not destination.** VibeAll exists because personal agents
cannot yet split conversations, dispatch work and verify results on their
own. The endgame interaction is one-shot. Every rule here should be written
so an assistant could one day absorb it as default behavior; if a rule only
makes sense as permanent ceremony, it is probably wrong. Being absorbed is
success, not failure.

## Verdict 2026-12-25: grow gotchas, freeze the framework

Evidence from real use: every save came from a concrete discipline
grown out of an incident (blind review catching tier contradictions,
settle-as-delivery, same-session continuation, verify-then-build).
Only coding/pm/ops workers fire daily; the rest stay frozen or idle.

- Grow: gotchas. One per real incident, with replay. This is the
  asset; it cannot be copied because it is a personal accident list.
- Hold: router + coding/pm/ops as-is. New rules enter only from
  incidents, never from design. Blind-run data decides which two
  disciplines become hard hooks.
- Stop: product ambitions. No completing frozen domains, no install
  tooling, no marketplace listing. A real product grows co-maintainers
  and issues on its own (paihuo did); absence of that signal means
  personal configuration, not product.

Correct end state: absorption. Disciplines move into AGENTS.md and
habit, gotchas into projects, the framework stops needing maintenance.

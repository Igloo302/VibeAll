> Note: the table below is the author's personal example of model and quota allocation; specific model names can be replaced according to your own subscriptions and environment. The routing idea (allocating by task uncertainty/domain density, decoupled from the repository) is the reusable part.


```yaml
# === Currently active routing configuration (change active_profile or a role's agent/model/effort to take effect globally) ===
active_profile: normal   # Options: normal | no-grok | eco

# For agent, write the T3 providerInstanceId; the effort field name differs by agent:
#   antigravity -> thought_level | claudeAgent -> effort | cursor -> reasoning_effort
#   acpRegistry_codebuddy_code -> thought_level
# Available model values: antigravity uses gemini-4-neon / gemini-4-hydrogen;
#   claudeAgent uses deveco/DeepSeek-V4.1-Flash-1017 (with a [1m] suffix in ~/.claude);
#   cursor uses grok-4.7; codebuddy uses glm-5.4 / deepseek-v4.1-flash.

profiles:
  # Default profile: AGY for architecture, Claude Code carries the build, AGY for review
  normal:
    architect:      {agent: antigravity,  model: gemini-4-neon, effort: medium}
    builder:        {agent: claudeAgent,  model: deveco/DeepSeek-V4.1-Flash-1017, effort: high}
    builder_ui:     {agent: antigravity,  model: gemini-4-hydrogen, effort: high}
    reviewer:       {agent: antigravity,  model: gemini-4-hydrogen, effort: high}
    reviewer_deep:  {agent: cursor,       model: grok-4.7, effort: high}   # Upgrade only for architecture/Schema/security/high-risk cases
    rescue:         {agent: antigravity,  model: gemini-4-neon, effort: high}

  # Grok quota exhausted: deep review shifts to Codebuddy's GLM-5.4
  no-grok:
    architect:      {agent: antigravity,  model: gemini-4-neon, effort: medium}
    builder:        {agent: claudeAgent,  model: deveco/DeepSeek-V4.1-Flash-1017, effort: high}
    builder_ui:     {agent: antigravity,  model: gemini-4-hydrogen, effort: high}
    reviewer:       {agent: acpRegistry_codebuddy_code, model: glm-5.4, effort: high}
    reviewer_deep:  {agent: acpRegistry_codebuddy_code, model: glm-5.4, effort: high}
    rescue:         {agent: antigravity,  model: gemini-4-neon, effort: high}

  # End of month / nighttime quota saving
  eco:
    architect:      {agent: antigravity,  model: gemini-4-neon, effort: low}
    builder:        {agent: acpRegistry_codebuddy_code, model: deepseek-v4.1-flash, effort: high}
    builder_ui:     {agent: antigravity,  model: gemini-4-hydrogen, effort: medium}
    reviewer:       {agent: acpRegistry_codebuddy_code, model: deepseek-v4.1-flash, effort: high}
    reviewer_deep:  {agent: acpRegistry_codebuddy_code, model: glm-5.4, effort: high}
    rescue:         {agent: antigravity,  model: gemini-4-neon, effort: high}
```

# Model and tool routing table (manual cheat sheet)

> **Positioning**: a plan-switching and downgrade quick-reference table purely for humans to read -- **not wired into any code repository, not hardcoded into `AGENTS.md`, and with no environment-variable scripts to maintain**; compatible with macOS and Windows, switch manually at any time according to remaining plan quota.

## 1. Stage routing and downgrade master table

| Development stage | Token share | Preferred mainstay | Quota-exhausted / value alternative | Recommended Harness / tool |
| :--- | :--- | :--- | :--- | :--- |
| **Solution design and architecture** | ~10% | **AGY, Gemini 4 Neon (medium)**<br>Set the architecture, write `spec.md` | AGY, Gemini 4 Hydrogen (high)<br>Codebuddy, GLM-5.4 | AGY |
| **Day-to-day execution coding** | ~75% | **Claude Code, deveco DeepSeek V4.1 Flash (high)**<br>Carries the bulk; switch to a strong model for writing in high-risk domains (core state machines/XR interaction/concurrency/native bridging) | Codebuddy, deepseek-v4.1-flash<br>Cursor, Composer 2.5 | Claude Code |
| **Frontend UI / complex Agents** | ~5% | **AGY, Gemini 4 Hydrogen (high)**<br>High first-try success rate, strong discipline | Cursor, Composer 2.5 | AGY |
| **Code Review** | ~10% | **AGY, Gemini 4 Hydrogen (high)**<br>Upgrade: Grok Build, grok-4.7 (high) | Codebuddy, GLM-5.4 (high) | AGY (default) / Grok Build (deep) |
| **Hard troubleshooting / extra-large refactoring** | Occasional | **AGY, Gemini 4 Neon (high)** | Grok Build, grok-4.7 (high) | AGY / Grok Build |

## 2. Day-to-day switching mindset (shared across macOS / Windows)

1. **Separate windows for planning and coding**: in **AGY**, use Gemini 4 Neon (medium) to freeze `docs/specs/<task>.md`, then switch straight to **Claude Code** (deveco DeepSeek V4.1 Flash, high) to work from the Spec; only the 5% of pure frontend UI / complex Agent tasks stay in AGY, done in one go with Gemini 4 Hydrogen (high).
2. **One-click alternative when quota runs dry**: for nighttime batch tasks or the `eco` profile, switch to **Codebuddy Code** running `deepseek-v4.1-flash` (high), and use `glm-5.4` (high) for complex review.
3. **Three-level review funnel (saves Grok quota)**:
   - **L1 mechanical gate (0 tokens)**: first get local `typecheck + lint + test` passing; do not let a review model look at low-level compile errors.
   - **L2 cheap first pass (DeepSeek-V4.1-Flash)**: check for gaps against the `git diff` and the Spec AC / four states; **for ordinary small/medium changes, if the first pass finds no P0, a visual smoke test is enough -- no need to bring in Grok**.
   - **L3 heterogeneous final review (`grok -p`, read-only)**: manually run one fault-picking pass only when underlying architecture, database Schema, safety red lines, or complex concurrency changes are involved.
4. **3-strike circuit-breaker fallback**: when the same error resists 3 attempts or an extra-large cross-module refactoring is needed, switch straight back to **AGY + Gemini 4 Neon (high)** to read the full context and break the deadlock; if you suspect a new pitfall in a third-party library/SDK, switch to **Grok Build + grok-4.7** to check community pitfall reports.

## 3. Domain-density routing (new in v2.2, higher priority than stage routing)

Routing looks first at **task uncertainty and domain density**, then at stage:

- **Use a strong model for writing in high-density domains**: core state machines, XR spatial interaction, concurrency, native bridging -- many SDK pitfalls and much implicit state that a Spec cannot enumerate. At the writing stage, use a strong model from the `architect` / `rescue` profile directly (or Hydrogen from `builder_ui`); do not let a cheap model write it and then rely on circuit breakers and firefighting. Counting session restarts and human firefighting, the total bill is higher.
- **Cheap models only take low-density work**: boilerplate code, test completion, simple UI assembly, mechanical refactoring. The `builder` profile's day-to-day allocation is bounded by this; beyond it, upgrade -- do not tough it out.
- **The eco profile follows the same rule**: when saving quota, first lower the model tier for low-density tasks; high-density domains do not get downgraded -- better to run one fewer parallel line.

# Permission tiers

Load before any action that writes, spends, merges, publishes, or changes direction.

Permission tiers are **global** and use the single `T1 / T2 / T3` scale (never conflated with research depth or design fidelity). Judge every action on reversibility, blast radius, and shared-state or external side effects.

**T1 — Read-only (close silently).**
Scouting, checks, read-only plans, blind reviews, verification passes, and local lint/audit runs with no file mutations or external side effects. Mention the result at delivery; do not interrupt.

**T2 — Isolated or reversible write (proceed inside approved scope).**
Drafts, isolated worktree edits, staging environments, backups, and up to 2 local self-repair attempts inside the approved Brief boundary. Broadcast a concise one-line note when notable: model fallback/change (name actual model), skipped verification (say what did not run; never claim "all tests pass" for a subset), or remaining P1/debt left for human judgment.

**T3 — Irreversible or shared-state write (stop and wait for human confirmation).**
Hard stop before executing:
- Merging to `main`, pushing, releasing, or deleting files/unmerged worktrees.
- Production or live infrastructure changes, network/lockout-risk ops, shared-service restarts.
- Canon commits into a shared vault.
- Outward publishing or external messages (including PM finalized doc publish to cloud and writing handoff to media publish).
- PM cloud **writes** (status push, Spike/defect row updates, doc create) — reads stay **T1**.
- Modifying live Skills, Router rules, workflows, or global config.
- Product/scope changes outside the approved plan, schema/public API changes, unplanned spend, or >2 failed rework rounds (`stopped:escalated`).

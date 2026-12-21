# VibeAll Router

Dispatch layer for personal agents, split by domain. The router
coordinates; cold-start workers execute; scripts verify.

**Architecture invariant: token burn sinks into the worker.** Reading
code, writing code, verification scans, and blind review all happen in
the worker layer. The router only triages, writes briefs, dispatches,
runs mechanical receipt checks, and reports in plain language. If a
feature makes the router read diffs or judge code quality, it belongs
in the worker edition instead.

- `coding/` — coding dispatch module v0.1, self-contained (triage,
  star contract, audit-receipt verification, session topology,
  plain-language discipline). Blind-run ready; criteria in its README.
- Later domains (writing, research, design, ...) are admitted only
  through the six-question sieve in `docs/design-bar.md`. A shared
  core is extracted only when a second domain proves what is shared.

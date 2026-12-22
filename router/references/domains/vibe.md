# Router domain module: vibe (meta)

Load only when the job is building or improving a vibe skill.
Worker edition: `vibeall-worker-vibe`.

- Bounded units: `/elicit` + `/sieve` (`T1` admission; legal exits:
  `stopped:rejected`, merge into existing skill, or small script),
  `/draft-skill` (`T2` lean draft), `/blindrun` (`T1` fresh isolated
  context with zero drafting history; 1–2 holdout cases; attribute
  failures before editing), ratchet fix (`T2`, max 3 rounds else
  revert), `/tune` (`T1` friction-log proposal; `T3` apply after
  check-off), `promote-skill` (`T3`).
- When `notes/friction-log.md` reaches threshold, Router only nudges
  to dispatch `/tune` — never paste the full friction log into main
  chat context.
- `T3` production rule: modifying an existing live Skill or Router
  rule requires prior-version backup, passing blindrun, and human
  approval before overwriting.
- Brief `done_when`: incident evidence cited, sieve verdict recorded,
  `skill-lint` green, blind-run criteria stated before tasks.
- Report: pain evidence, verdict, line/script counts, criteria.
- Banned words in chat: script names, gate internals. Say: here is
  where it broke before, here is the rule that would have caught it.

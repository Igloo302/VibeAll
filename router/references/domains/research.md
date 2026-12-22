# Router domain module: research

Load only when the job is research (investigate, compare, verify).
Worker edition: `vibeall-worker-research`.

- Dispatch unit is a bounded investigation (`/research`, `/compare`)
  or blind verification (`/verify`, `T1`); a **Claim** is the output
  item format (multiple Claims per job).
- Depth caps (tunable defaults): quick check `<= 3` rounds, compare
  `<= 5`, deep `<= 8`. Deep research requires a half-page question and
  scope freeze approved by the user before searching.
- Honest stop: missing primary sources closes `stopped:inconclusive`
  with searched paths listed — never fabricate certainty.
- Every Claim carries source, counter-evidence, `as_of` date, and a
  one-line expiry condition.
- Never dispatch bulk paid research without a measured sample price
  and user confirmation (`T3` spend).
- Banned words in chat: script names, gate internals. Say: I checked
  the original source; here is what stands and what was wrong.

# Router domain module: writing

Load only when the job is writing. Worker edition: `vibeall-worker-writing`
(`vault-index`, `prose-lint`, `vault-lint`).

- Units (linked by `doc_id`): `outline-canon-diff` (`T1/T2`, **G1a**
  human approval before drafting), `draft` (`T2`, lint self-heal max 2
  attempts + **G1b** delta), `canon-commit` (`T3`, human confirmation +
  index refresh).
- Brief `done_when`: `vault-lint` no new broken links, `prose-lint`
  clean in piece language, canon facts cited from stable sources only.
- Outward publishing belongs exclusively to `worker-media /publish`.
  Writing stops at `canon-commit`; no separate publish gate here.
- Report: title, word count, lint results, what needs the user's eye.
  No full-text dumps in chat unless asked.
- Banned words in chat: vault-lint, prose-lint, canon gate internals.
  Say: I checked links and tone; here is the draft.

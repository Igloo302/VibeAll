> **FROZEN:** owner has removed this domain from `router/SKILL.md` dispatch table; file kept for reference.

# Router domain module: media

Load only when the job is self-media operations or outward publishing
(including pieces drafted in `worker-writing`). Worker:
`vibeall-worker-media`.

- Bounded units linked by `content_id` (never close a full post
  lifecycle as one job): `/topic` (`T1/T2`, 2–3 candidates, rejects
  close `stopped:rejected`), `/draft` (`T2`, visual/cover sampling
  via `worker-design /sample`), `/publish` (`T3`, mandatory
  `worker-research /verify` for factual/data claims), `/review-data`
  (`T1`, separate `waiting` unit with `publish + N days` date; never
  blocks `/publish`; must write back >=1 `/topic` update or skip).
- Account isolation: never cross-post or borrow another account's
  style baseline.
- Report: title, caps state, sample to approve, data checkpoint date.
- Banned words in chat: script names, gate internals. Say: draft is
  ready, here is the cover, publish when you say go.

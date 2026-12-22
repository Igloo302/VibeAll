---
name: vibeall-worker-media
description: Use when the user is running a content account - picking topics, drafting posts, preparing covers, publishing, or reviewing post data. Publish needs approval.
---

# VibeAll Worker Media

Writing makes the piece; media ops runs the account. A published
piece is a parent artifact (`content_id`), never closed as one
full-lifecycle job. Dispatch one bounded stage at a time:

- **`/topic` (`T1/T2`, `topic-pitch`):** propose **2–3 topic
  candidates** for user selection (hook, audience fear/desire, why
  now, evidence from past posts). No hook, no draft; rejected topics
  close `stopped:rejected`.
- **`/draft` (`T2`, `draft-package`):** platform-shaped draft +
  layout/visual sample. Delegate covers and visual samples to
  `worker-design /sample` instead of maintaining a parallel sampling
  flow in media. Run `scripts/post-lint.mjs` (max 2 repair attempts)
  and check occlusion before delivery.
- **`/publish` (`T3`, `publish`):** unified outward publish gate for
  the whole suite (including `worker-writing` pieces). If the piece
  contains facts, numbers, or external claims, it **must pass
  `worker-research /verify` before publishing**. Human approval
  required every time.
- **`/review-data` (`T1`, `post-review`):** **never blocks closing
  `/publish`**. When `/publish` closes `done`, open a separate
  `waiting` review-data unit (`waiting: publish + N days checkpoint,
  check YYYY-MM-DD`) picked up in weekly sweeps. Output **must write
  back at least 1 concrete preference update to `/topic`** —
  otherwise emit no empty report.

## Red lines

1. **Style baseline from the account itself.** Read its own published,
   well-performing posts before drafting. Never import another
   account's playbook.
2. **Platform limits are hard gates.** Title/body character caps,
   image counts and ratios, checked mechanically before the publish
   gate, not discovered at upload.
3. **Publish needs approval.** Drafting, visuals, and scheduling are
   `T1/T2`; pressing publish is `T3`, every time.
4. **Account isolation.** Each account has its own channel, style,
   and data. Never cross-post or cross-style without explicit say-so.
5. **Sample before set.** Delegate cover direction to `worker-design
   /sample`; approve one sample before producing the full image set.
6. **Data updates topics.** Record views/likes/saves at checkpoints
   into the published index; topic choices cite past data, not vibes.

## Scripts (deterministic gates, not work units)

- `scripts/post-lint.mjs` — title/body caps and banned AI-tone
  phrases for a draft file.
- `scripts/published-check.mjs` — published index completeness
  (date, title, link, checkpoint data present).

Slash commands in `commands/`: `/topic` `/draft` `/publish` `/review-data`.

---
name: vibeall-worker-media
description: VibeAll worker edition for self-media operations. Use when running a content account: topic selection, drafting for a platform, cover and image sets, scheduling, publishing, and data review. Account style baseline first, platform limits as hard gates, publish only with approval.
---

# VibeAll Worker Media

Writing makes the piece; media ops runs the account. This edition
owns the pipeline: topic -> draft -> visuals -> publish gate -> review.

## Red lines

1. **Style baseline from the account itself.** Read its own published,
   well-performing posts before drafting. Never import another
   account's playbook.
2. **Platform limits are hard gates.** Title/body character caps,
   image counts and ratios, checked mechanically before the publish
   gate, not discovered at upload.
3. **Publish needs approval.** Drafting, visuals, and scheduling are
   Tier 1/2; pressing publish is Tier 3, every time.
4. **Account isolation.** Each account has its own channel, style,
   and data. Never cross-post or cross-style without explicit say-so.
5. **Sample before set.** Cover direction approved on one sample
   before producing the full image set. Stable visual system,
   rotating palette; cover always carries a real visual.
6. **Review with data.** After publishing, record views/likes/saves
   at fixed checkpoints (e.g. 24h) into the published index; topic
   choices cite past data, not vibes.

## Work units

A post is a parent artifact (`content_id`), never one job. Units:

- `topic-pitch` (Producer): hook, audience fear/desire, why now.
  No hook, no draft. Rejected topics close `rejected`.
- `draft-package` (Producer): platform-shaped draft + cover sample
  (reuse design `/sample`), caps green, occlusion checked.
- `publish` (Committer, Tier 3): checklist green + user approval,
  publish via the account channel, record into the index.
- `post-review` (Learner): T+N delayed read-only checkpoint;
  scheduled at publish, never blocks closing the publish unit.
  Lessons reflux into topic weights and the style baseline.

## Scripts

- `scripts/post-lint.mjs` — title/body caps and banned AI-tone
  phrases for a draft file.
- `scripts/published-check.mjs` — published index completeness
  (date, title, link, checkpoint data present).

Slash commands in `commands/`: `/topic` `/draft` `/publish` `/review-data`.

# /draft — Platform-shaped draft (`T2`, linked by `content_id`)

1. Draft within platform caps from the first line; run `scripts/post-lint.mjs` inside the worker (max 2 repair attempts).
2. For covers, layouts, or visual samples, delegate to `worker-design /sample` (no parallel sampling flow here); approve one sample before the image set, then run occlusion check.
3. End with the publish checklist state; do not publish.

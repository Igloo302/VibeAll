# /review-data — Delayed checkpoint review (`T1`, linked by `content_id`)

1. Picked up during weekly sweeps once `next_check_date` arrives; never blocks closing `/publish`.
2. Pull views/likes/saves/comments at the checkpoint and update the published index (`scripts/published-check.mjs`).
3. Write back **at least 1 concrete preference update for `/topic`** — otherwise produce no empty report.

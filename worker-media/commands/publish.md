# /publish — Unified outward publish gate (`T3`, linked by `content_id`)

1. If the draft contains facts, numbers, or external claims, pass `worker-research /verify` first.
2. Checklist: caps green, visuals checked, account/channel correct, AI declaration where required.
3. Wait for human approval (`T3`), publish via the account's own channel, record into the published index, and close `/publish` as `done`.
4. Open a separate `waiting` `/review-data` unit (`waiting: publish + N days checkpoint, check YYYY-MM-DD`); review-data never blocks closing `/publish`.

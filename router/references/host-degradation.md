# Host Degradation Matrix

Different hosts expose different isolation primitives. Match the workflow to the strongest rung your host genuinely supports — never pretend you have isolation you do not have. (`L0 / L1 / L2` is reserved for design fidelity.)

## Three-rung degradation table

| Rung | Host capability | Scout (read-only lookup) | Coding (single-lane edit) | Review (read-only check) |
| :--- | :--- | :--- | :--- | :--- |
| **Rung 2** | Native subagent tool | Isolated read-only subagent, no chat history | Fresh cold-start subagent with only the brief and workspace path; serial, one job at a time | Reuses VibeAll Coding internal review if installed; otherwise fresh read-only review subagent |
| **Rung 1** | Headless CLI process | Separate read-only CLI invocation (`--no-history` / fresh cwd context) | Separate headless CLI process launched from the persisted brief on disk; wait for JSON receipt | Reuses VibeAll Coding internal review if installed; otherwise separate headless read-only CLI review process |
| **Rung 0** | Chat-only host (no subagents, no headless CLI) | Manual inspection inside current chat, labeled as non-isolated | Write self-contained handoff pack (`.vibeall/dispatch/<job-id>/brief.md`) for the user to run in a fresh window and bring back the receipt | Do not run self-review in the same chat and call it independent; ask user to run a fresh window for review if Coding edition is absent |

## Rung-specific rules

### Rung 2 — Subagent host

- Pass only the generated brief path (or its exact contents) and workspace path.
- Never forward the main conversation transcript.
- Enforce serial coding dispatch: wait for the active worker's receipt and run `audit-receipt.mjs` before launching the next job.

### Rung 1 — Headless CLI host

- Persist the brief via `dispatch.mjs` before spawning the process.
- Capture only the final structured JSON callback (≤ 200 words) back into the main session; leave raw stdout/stderr logs on disk.
- Check exit code and run `audit-receipt.mjs` before accepting completion.

### Rung 0 — Chat-only host (honesty rules)

- **State clearly that there is no independent isolation.** Tell the user in plain language that this chat cannot spin up a separate fresh worker.
- **Never fake a green light.** Do not run `audit-receipt.mjs` on fabricated evidence, do not invent hashes, and do not mark an unverified item as passed.
- **Still persist the handoff pack.** Run `dispatch.mjs` (or output the Brief v2 envelope cleanly) so the user can open a fresh session, paste it, and return the receipt for verification.
- If the user asks you to proceed inside the same chat anyway, record the limitation clearly in the report and mark independent verification as pending.

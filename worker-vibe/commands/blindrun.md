# /blindrun — Isolated quality quantification (`T1`, fresh context)

1. **Mandatory isolation:** start in a brand-new context with zero drafting conversation history (`blindrun/` is the isolated evaluation sandbox).
2. Set criteria before tasks: trigger rate, real defects, bypass rate, clarification rounds, callback size. Keep `1–2` holdout cases untouched during tuning.
3. Run real tasks with no reminders; record every incident and escape.
4. On failure, **attribute root cause first** (`test set flaw` | `brief unclear` | `skill defect`) — never edit the skill blindly. Only attributed skill defects enter `T2` ratchet fixes (max **3** consecutive rounds, else stop and revert).

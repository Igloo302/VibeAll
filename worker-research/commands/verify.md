# /verify — Blind claim verification (`T1`, default cap `<= 3` search rounds)

1. Take the claim to its primary source (within `<= 3` search rounds); check unit/currency/period.
2. Verdict: `stands` / `corrected` (give right number) / `stopped:inconclusive` (list searched paths/queries when no primary source is found).
3. Record `as_of` (`YYYY-MM-DD`) and expiry condition; flag downstream documents reusing wrong claims.

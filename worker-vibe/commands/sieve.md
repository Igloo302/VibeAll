# /sieve — Admission check (`T1`, admission unit)

1. Question zero: long-running, stable workflow, human-bandwidth bottleneck.
2. Six questions: trigger, input files, gate, output landing, upgrade rule, deterministic script anchor (hard veto in engineering).
3. Run a naked baseline + seal incidents (plus 1–2 holdout cases excluded from tuning).
4. Verdict: admit, or take one of three non-skill exits — `stopped:rejected` (do not build), merge into an existing skill, or just write a small script.

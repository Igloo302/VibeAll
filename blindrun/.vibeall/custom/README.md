# custom/ — user custom area

This directory **survives upgrades untouched**.

- `core/` is official VibeAll content; upgrades overwrite it wholesale, so edits there are lost.
- `custom/` is yours: project-specific rules, extra lexicons, additional scripts, team conventions.

Upgrade path: recopy `core/` over the old version; `custom/` is preserved as-is. Scripts and skills know nothing about `custom/` unless you explicitly reference it in the project's `AGENTS.md` route block.

Suggested layout:

- `custom/rules.md` — project-specific red lines (stricter than core is fine; looser is not).
- `custom/scripts/` — your own deterministic scripts, same conventions: JSON on stdout, human text on stderr, exit codes 0/1/2.
- `custom/lexicon/` — supplemental lexicons for prose-lint, if needed.

Do not put secrets, personal paths, or credentials here.

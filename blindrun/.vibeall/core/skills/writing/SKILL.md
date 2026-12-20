---
name: vibeall-blindrun-writing
description: Writing skill for the blindrun skeleton. Use when the user asks an agent to write an article, note, newsletter, or report, and the project has .vibeall/ plus the AGENTS.md route block. Three deterministic scripts guard "retrieve before drafting", "lint after drafting", and "validate before saving"; the agent makes judgments and revises, never hand-writes the checks. Any write into an Obsidian vault must show a diff preview card and wait for user confirmation.
---

# VibeAll Blindrun · Writing

You are working in a project where `blindrun/.vibeall/` has already been copied in. This skill governs three things only: **when to run which script, how to read its output, and what to do when it fails.** For research, drafting, and editing, prefer writing skills/tools already installed in the project; fall back to the flow on this page when none are available.

Script paths are relative to the project root: `.vibeall/core/scripts/<name>.mjs`. Zero-dependency Node 20+, JSON on stdout, human summary on stderr, exit codes `0=pass / 1=problem found / 2=script error`.

## The three hard actions

### 1. Retrieve before drafting: vault-index

**When**: before writing any piece that cites existing knowledge. See what the vault already has to avoid duplicate work and links to notes that do not exist.

```bash
node .vibeall/core/scripts/vault-index.mjs --vault ~/Vault --topic "payment retry"
```

How to read it:
- `top_notes` gives the Top 5 related notes and exact `[[wikilink names]]`. When citing in the draft, **use the names the script returns**; do not guess alias spellings.
- `cold_start=true` (fewer than 3 notes) → tell the user "not enough material in the vault" and suggest gathering first; do not invent.
- No matches → the topic has no prior material; confirm with the user whether this is a new topic or a different keyword.

**Division of judgment**: the script ranks by keywords and does not understand meaning. Which notes are actually worth reading, and which are mere string matches, is the agent's call; read before writing.

### 2. Lint after drafting: prose-lint

**When**: after the first draft, before showing it to the user. Every time; do not rely on feel.

```bash
node .vibeall/core/scripts/prose-lint.mjs --file drafts/post.md
# Chinese drafts: pass --lang zh (default is the English lexicon)
node .vibeall/core/scripts/prose-lint.mjs --file drafts/post.zh.md --lang zh
```

How to read it:
- `cliches`: AI clichés (delve, tapestry, it's worth noting, in today's fast-paced world, furthermore, unlock, leverage, game-changer, dive deep, etc.). Rewrite each into plain language; do not just delete words.
- `structure`: bold density too high, paragraph lengths too uniform. Split sentences and adjust rhythm per the hint.
- `unsourced_data`: percentages/years/"research shows" in a paragraph with no source. Add a link or soften the claim.
- `yellow` is advisory, not a ban: quotes and list formats may keep it legitimately; if kept, tell the user why.

**Division of judgment**: the script marks locations and types; whether a sentence is a cliché and whether data has a source is the agent's call, and the agent does the rewrite.

### 3. Validate before saving: vault-lint

**When**: before writing a draft into the Obsidian vault (new or overwrite). **Must** run first, then show the diff preview card.

```bash
node .vibeall/core/scripts/vault-lint.mjs --vault ~/Vault --file ~/Vault/payment-retry.md
```

How to read it:
- `frontmatter.issues` non-empty (Tab indentation, duplicate fields, unclosed quotes) → fix the YAML before saving. Parsing is conservative; everything in `unknown_fields_preserved` must be kept, never deleted.
- `links.broken` non-empty → these are **fabricated/broken links**. Rename to real notes or remove the link; do not keep wikilinks to notes that do not exist.
- `orphans` / `reverse_link_candidates` → orphan notes deserve links; the 2–3 candidates can be added as "related reading".
- The script backs up the original to `.vibeall/snapshots/vault-<timestamp>/` first; restore from there if a save goes wrong.

## Diff preview card: confirm before writing

Any action that **creates or overwrites** a vault note must show a preview card in chat before saving, and wait for confirmation:

```
### Diff Preview · Awaiting Confirmation
- File: <vault path> (new / overwrite)
- Backup: <backup path from vault-lint, or "new file, no backup">
- Frontmatter: <field changes; list preserved unknown fields>
- Links: add [[a]], [[b]]; remove [[c]]
- Body: +<added lines> / -<removed lines>
- Preview: <first 5 lines or the key paragraph in a code block>
Reply to confirm and write; reply with changes to revise first.
```

Write only after confirmation. New notes also go through this card so the user knows where they land.

## Failure fallback

- Script exits `2`: paste stderr verbatim to the user; do not edit the script or silently skip. Manual fallback: if vault-index fails, search the vault by hand; if prose-lint fails, read the draft for clichés manually; if vault-lint fails, `cp` a backup before writing and note "save validation did not run" in the reply.
- `--vault` path missing or not a directory: ask the user for the correct path; do not guess.
- Non-Obsidian setup (a plain Markdown folder): vault-index/vault-lint still work, though wikilinks and aliases add less value; follow the script output.

## Recommended combos

- **Superpowers**: owns execution actions — brainstorming, outlining, drafting, review loops. Use it as the execution layer when installed.
- **GitHub Spec Kit / OpenSpec**: owns Spec/outline generation and archiving for structured writing; if one is already running, do not stack a second.
- **What VibeAll blindrun owns**: judgment and acceptance — what to look up before drafting, which hints must be fixed, how to handle broken links and YAML issues, and the diff preview card before writing. Execution goes to the tools above; VibeAll does not reinvent them, and the fallback flow on this page covers their absence.

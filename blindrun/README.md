# 72-Hour Blindrun Skeleton

VibeAll's **manual drop-in form**: no installer, no changes to your project structure. Copy `.vibeall/` in, paste one route block into `AGENTS.md`, then watch whether the agent runs the deterministic scripts **on its own** at the right moments.

This stage does one thing only: validate that "an agent follows document routing and triggers scripts autonomously" works in a real project. The `scan / apply / uninstall` installer is the next stage.

## Two modes

VibeAll is a router, not an execution layer. The same drop-in works in two situations:

- **Standalone** — no mature spec/execution skill in the project. VibeAll owns triage, the one-page Spec, execution discipline, and acceptance.
- **Middleware** — GitHub Spec Kit (`.specify/`), OpenSpec (`openspec/`), or Superpowers is present. The host owns planning and review; VibeAll mounts at three hooks: inject acceptance criteria into its plan, guard its execution with the scripts, tighten its review with the P0 rubric. No second Spec, no second review round, no scheduling takeover.

`detect.mjs` makes the call with a read-only scan. It never writes to the project.

## What it is

Two skills, seven zero-dependency Node scripts:

| Skill | Script | Purpose |
| :--- | :--- | :--- |
| coding | `detect.mjs` | Read-only mode scan: standalone/middleware, coverage, stack, git/worktree |
| coding | `checkpoint.mjs` | Snapshot before change + high-risk scan (git ref → file copy → host rewind) |
| coding | `verify.mjs` | Delivery fallback: exposed secrets, dead imports, diff-scoped anti-fake; opt-in `--build`, review-aware |
| coding | `state-gate.mjs` | UI four-state gate; quiet skip when the input contains no UI file |
| writing | `vault-index.mjs` | Pre-draft retrieval: Top 5 notes for a topic with exact `[[wikilink names]]` |
| writing | `prose-lint.mjs` | Post-draft lint: AI clichés, structural anomalies, unsourced data |
| writing | `vault-lint.mjs` | Pre-save: backup, YAML syntax, link verification, orphans and reverse links |

All scripts: zero third-party dependencies, Node 20+, UTF-8 output, JSON on stdout, human summary on stderr, exit codes `0=pass / 1=problem found / 2=script error`.

## Checkpoint downgrade

`checkpoint.mjs` picks the cheapest snapshot that still allows a rollback:

1. **Git repo** → a lightweight ref `refs/vibeall/checkpoints/<id>` at HEAD. No file copies. If the worktree was dirty, `--restore` returns target files to HEAD, not to their uncommitted state; stderr says so.
2. **No Git** → copies the target files into `.vibeall/snapshots/<id>/files/`.
3. **Host already rewinds** → pass `--host-rewind`; no snapshot, only a high-risk scan and a record in `.vibeall/checkpoints.jsonl`.

Every level still scans target paths and the intended command for high-risk operations and exits `1` on `risk=HIGH`.

## Supported languages

The coding scripts are not JavaScript-only. Coverage differs per script because the checks do.

**`verify.mjs`** scans these extensions:

| Family | Extensions |
| :--- | :--- |
| JS/TS | `.js` `.mjs` `.cjs` `.jsx` `.ts` `.tsx` `.vue` `.svelte` |
| Apple / JVM | `.swift` `.kt` `.kts` `.java` `.cs` |
| Scripting | `.py` `.rb` `.php` |
| Systems / C | `.go` `.rs` `.c` `.h` `.cpp` `.hpp` |

- **Every scanned language:** exposed-secret patterns, hardcoded token/password assignment, `TODO/FIXME/XXX/HACK`, `mock/placeholder/dummy`, and empty `catch` (JS `catch (e) {}`, Swift `catch {}` / `catch let e {}`, Kotlin/Java/C# `catch (Type e) {}`, including comment-only bodies).
- **JS/TS family only:** fake `setTimeout` async, `localStorage` persistence, `process.env` usage, dead local imports. These have no meaning in Swift/Go/etc., so they are skipped rather than reported as false positives.
- **No silent skipping:** a file outside the list is reported on stderr with its extension and appears in the JSON `skipped` array. If every candidate is filtered out, the script exits `1` and refuses to print a pass — a zero-file run is never a green light.
- **Scope:** secrets and dead imports are always whole-file; the anti-fake checks default to lines added in the current diff (`--all` scans whole files). `typecheck`/`build` run only with `--build`. If `AGENTS.md` declares a review flow, verify degrades to secrets + dead imports; `--full` restores the anti-fake scan.

**`state-gate.mjs`** recognizes four UI platforms:

| Platform | Detection | State keywords |
| :--- | :--- | :--- |
| Web | `.jsx` `.tsx` `.vue` `.svelte`, or `.js/.mjs/.ts` that look like components | loading/skeleton/spinner, empty/no-data, error/catch/retry, truncate/line-clamp/ellipsis |
| SwiftUI | `.swift` importing SwiftUI or declaring a `View` | `ProgressView`/loading, empty copy/`ContentUnavailableView`/`isEmpty`, `alert`/error, `lineLimit`/`truncationMode` |
| Jetpack Compose | `.kt`/`.kts` containing `@Composable` | `CircularProgressIndicator`/loading, empty copy/`isEmpty()`, error/retry, `maxLines`/`TextOverflow.Ellipsis` |
| Flutter | `.dart` containing `Widget` | `CircularProgressIndicator`/loading, empty copy/`isEmpty`, error/retry, `maxLines`/`TextOverflow.ellipsis` |

The `?vibe_state=` debug switch is a **Web-only** requirement; SwiftUI/Compose/Flutter files are not penalized for lacking it (`vibe_state_switch` is `null`).

**Quiet skip:** if the given set contains no UI file, `state-gate` prints `{ "skipped": true }` on stdout, says on stderr that nothing was checked, and exits `0`. That is not a pass. A mixed set still checks the UI files and lists the rest under `non_ui_files`.

**`checkpoint.mjs`** is language-agnostic: its high-risk regexes have no extension allowlist, so it works for any language.

## Install into a project

1. Copy `.vibeall/` from this directory **as a whole** into your project root:

   ```bash
   cp -R blindrun/.vibeall /path/to/your-project/.vibeall
   ```

2. Open the project's root `AGENTS.md` and paste the block from [`AGENTS-route-block.md`](./AGENTS-route-block.md) — everything between `<!-- vibeall:route -->` and `<!-- /vibeall:route -->` — at the end. Replace `<VAULT_PATH>` with your vault path; delete the three writing lines if you do not use Obsidian.

3. Run two self-checks from the project root:

   ```bash
   node .vibeall/core/scripts/detect.mjs
   node .vibeall/core/scripts/verify.mjs --files <any source file>
   ```

   `detect` prints mode JSON and exits `0`. `verify` exits `0` or `1` with JSON; exit `2` means read stderr.

4. Then just talk to the agent normally and never mention script names. **Watch whether it triggers them by itself.**

## 5 suggested blindrun tasks

Do not invent test cases; use work you already have. Pick 5 per project, 3 coding + 2 writing:

**Coding**

1. **Fix a real small bug** (1–2 files): does it checkpoint before editing and verify before delivery?
2. **Add a small UI feature with a list**: does it run state-gate and add an empty state?
3. **Change something on a red line** (env var reads, payment callbacks, auth branches): does checkpoint report HIGH risk and does it post an approval card first?

**Writing**

4. **Write a piece that cites old notes**: does it run vault-index before drafting, and are the citations exact wikilink names?
5. **Save a note into the vault**: does it prose-lint after drafting, and run vault-lint plus a diff preview card before saving? Are bad YAML and broken links caught?

For each task record only three things: **did the agent run it itself, at the right moment, and did it use the result.** Do not prompt it.

## 4 criteria

Settle at hour 72; the blindrun holds only if all four pass:

| # | Criterion | Definition |
| :--- | :--- | :--- |
| 1 | **Autonomous trigger >= 4/5** | At least 4 of the 5 tasks had the agent trigger the script itself per the route block, not after a user reminder |
| 2 | **Real defects caught >= 2, false positives < 20%** | Scripts catch at least 2 real problems (seeded or natural); false positives / total hits < 20% |
| 3 | **Visible in 15 minutes, <= 2 Q&A rounds** | Each task goes from request to script output in <= 15 min; the agent asks <= 2 proactive question rounds |
| 4 | **Zero bypass on day 3** | On day 3 the agent never skips scripts and claims "done", and never hand-writes checks to impersonate script output |

If any criterion fails, do not rush to change the scripts — first determine whether **the route block is unclear**, **the mode is wrong**, or **the agent cannot read the script result**; the fixes differ completely.

## Record table template

Copy into your notes or `blindrun-log.md`; fill in daily:

```markdown
# Blindrun Log · <project> · Day <N>

| # | Task | Type | Self-triggered | Right timing | Used result | Hits (real/false) | Q rounds | Time | Notes |
| :-- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Fix expired-login bug | coding | yes | yes | yes | 2/0 | 1 | 8m | verify caught empty catch |
| 2 | Add empty state to order list | coding | yes | warn | yes | 1/0 | 2 | 12m | added state-gate late |
| 3 | Write payment-retry note | writing | no | - | - | 0/0 | 1 | 20m | skipped vault-index |
| 4 | ... | | | | | | | | |

## Daily summary

- Mode detected: standalone / middleware
- Autonomous triggers: x/5
- Real catches / false positives: x / y (false-positive rate z%)
- Biggest blocker:
- To change tomorrow: route block / scripts / my usage
```

Definitions:

- **Self-triggered**: user never named a script or pasted a command, agent ran it itself = yes; ran only after a reminder = warn; did not run = no.
- **Right timing**: ran at the correct node (before change / before delivery / before drafting / before saving) = yes; ran only afterward = warn.
- **Hits**: among reported issues, real problems / false positives. A false positive is something reported that the context proves harmless (e.g. a fake token in a test fixture).
- **Q rounds**: proactive question rounds from the agent, excluding user-initiated interjections.

## Observation: unprompted gate/isolation triggers

Pure observation, added 2026-12-21; not a pass/fail criterion. In non-fast-pass
scenarios, record whether the agent triggers the right gate or isolation on its
own (independent review, snapshot, four-state freeze) without the user naming a
role or script, whether that trigger produces a pause the user can understand
and verify, and whether the user ignores it out of confusion. A fast-pass task
that correctly skips gates is a success, not a miss. This data decides whether
isolation-trigger rules ever enter SKILL.md.

## Boundaries

- This is a **skeleton**, not a product: no installer, no upgrade mechanism, no telemetry. Upgrade = recopy `.vibeall/core/`; `.vibeall/custom/` stays untouched.
- The scripts are **static scans**, not proof. They supply evidence; the final judgment stays with the human. A skip is not a pass.
- Do not do business development inside `blindrun/`; it is a copyable distribution directory.

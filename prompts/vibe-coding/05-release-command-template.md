
# General Release Command Template (`.agents/commands/release.md`)

> Save the content below directly as any project's `.agents/commands/release.md`, and replace the 5 lines under `[Project config]` with real commands. It does not depend on a long conversation and works on both macOS and Windows.

---

```markdown
# `/release` — Release Check and Manual Confirmation Command

> **Red line**: Before I explicitly reply **"confirm release"**, you must **never** modify the version number, write to `CHANGELOG.md`, run `git commit` / `git tag` / `git push`, or call any upload/release command.

---

## [Project config] (fill in real commands when first adding this to the repo; write "none" if there is none)
- **Default release branch**: `main`
- **Version config file**: <!-- e.g. package.json / app/build.gradle.kts / pyproject.toml / Info.plist -->
- **Local check commands**: <!-- reference the typecheck + lint + test commands from the subdirectory AGENTS.md directly -->
- **Release build command**: <!-- e.g. npm run build / .\gradlew.bat :app:assembleRelease / xcodebuild archive -->
- **Release channel and upload command**: <!-- e.g. gh release create / npm publish / vercel --prod / pico-release-cli (note if it only creates a draft or needs manual upload) -->

---

## Step 1: Read-only inventory and Changelog draft (do not write files)
1. **Check repo state**:
   - Confirm you are on the default release branch and `git status --short` is empty (working tree clean).
   - Run `git fetch origin` (read-only) and confirm local `HEAD` is not behind the remote and has no unresolved conflicts; if a completed Spec has not been archived yet, remind me to move it into `docs/specs/archive/` first.
2. **Inventory version and commits**:
   - Read the latest tag: `git tag --sort=-v:refname` (take the latest `vX.Y.Z`; if there is none, record it as `first release`).
   - Read the change commits: `git log <last_tag>..HEAD --oneline` (for a first release, take recent commits).
   - Read `CHANGELOG.md` (if there is none, note "will be created") and the current milestone in `docs/ROADMAP.md`.
3. **Propose a version number and Changelog draft**:
   - Following SemVer (`patch` fixes / `minor` new features / `major` breaking changes), give a proposed target version `vX.Y.Z` and the reason.
   - Filter out noise commits like `wip` and formatting tweaks, and organize a readable **Changelog draft** under `Added` / `Changed` / `Fixed` / `Breaking`.

## Step 2: Run local checks and a Release build pre-check
1. **Pass local checks**: Run the `typecheck`, `lint`, and `test` from `[Project config]` in order; **if any one fails, stop immediately and report the error — do not skip it**.
2. **Verify the Release build**: Run the Release build command and confirm it packages correctly (record the artifact size and path; do not upload).
3. **Security self-check**:
   - Confirm the code and artifacts to be released contain no `.env`, hard-coded API Keys / Tokens, Keystore passwords, or temporary files like `screenshots/_tmp/`.
   - Verify the update rules for `versionName` / `versionCode` (or `version`) in the version file.

## Step 3: Manual confirmation before release (must stop and wait)
After the first two steps pass, **stop** and output the following "Release Confirmation Sheet":

### Release Confirmation Sheet (awaiting confirmation)
- **Release branch & HEAD**: `<branch>` @ `<short-sha>` (remote sync status)
- **Version change**: `<last_tag>` → **`<target_version>`**
- **Files to be modified**: `<list of version config files>`, `CHANGELOG.md`
- **Local checks and build**: `typecheck` ✅ · `lint` ✅ · `test` ✅ · `Release build` ✅ (with artifact size/path)
- **Security self-check**: credentials / sensitive files / temporary directories checked ✅
- **Changelog draft**:
  > (paste in full the release notes to be written)
- **Operations to run after confirmation**:
  1. Update the version number and `CHANGELOG.md`, and commit `chore(release): <target_version>`
  2. Create an annotated Tag: `git tag -a <target_version> -m "Release <target_version>"`
  3. Push the branch and Tag: `git push origin <branch> --follow-tags`
  4. Run the release command: `<specific command, or "none (Tag only / manual upload)">`

> Please check the information above. If the version number or Changelog needs adjusting, just tell me; if it looks good, reply **"confirm release"**.

## Step 4: Execute and wrap up after confirmation (only after receiving "confirm release")
1. **Write the version and commit**: Update the version file and `CHANGELOG.md`, and commit `chore(release): <target_version>`.
2. **Tag and push**: Create an annotated `git tag` and run `git push origin <branch> --follow-tags`.
3. **Run the release**: Run the release command listed in the confirmation sheet (if it fails, stop immediately and report; do not blindly retry or force-push with `--force`).
4. **Wrap-up report**: Give the final Tag, Commit SHA, and release link/artifact path, and remind me to update `docs/ROADMAP.md` as needed.
```


# 通用发布命令模板（`.agents/commands/release.md`）

> 将下方内容直接保存为任意项目的 `.agents/commands/release.md`，把 `[项目按需配置]` 里的 5 行换成真实命令即可。不依赖长对话，兼容 macOS 和 Windows。

---

```markdown
# `/release` — 发版检查与人工确认指令

> **红线**：在我明确回复 **“确认发版”** 之前，**严禁**修改版本号、写入 `CHANGELOG.md`、执行 `git commit` / `git tag` / `git push`，或调用任何上传/发布命令。

---

## [项目按需配置]（首次放入仓库时填真实命令，没有就填“无”）
- **默认发布分支**：`main`
- **版本配置文件**：<!-- 如 package.json / app/build.gradle.kts / pyproject.toml / Info.plist -->
- **本地检查命令**：<!-- 直接引用子目录 AGENTS.md 的 typecheck + lint + test 命令 -->
- **Release 构建命令**：<!-- 如 npm run build / .\gradlew.bat :app:assembleRelease / xcodebuild archive -->
- **发布渠道与上传命令**：<!-- 如 gh release create / npm publish / vercel --prod / pico-release-cli（仅建草稿或手动上传请注明） -->

---

## 第一步：只读盘点与生成 Changelog 草案（不写文件）
1. **检查仓库状态**：
   - 确认当前在默认发布分支，且 `git status --short` 为空（工作区干净）。
   - 执行 `git fetch origin`（只读），确认本地 `HEAD` 没有落后远端、没有未解决冲突；如果有已完成的 Spec 还没归档，提醒先移进 `docs/specs/archive/`。
2. **盘点版本与提交**：
   - 读取最近标签：`git tag --sort=-v:refname`（取最新 `vX.Y.Z`；没有就记为 `首次发版`）。
   - 读取变更提交：`git log <last_tag>..HEAD --oneline`（首次发版取近期提交）。
   - 读取 `CHANGELOG.md`（没有就注明“将新建”）和 `docs/ROADMAP.md` 当前里程碑。
3. **建议版本号与 Changelog 草案**：
   - 按 SemVer（`patch` 修复 / `minor` 新功能 / `major` 破坏性变更）给出建议目标版本号 `vX.Y.Z` 和理由。
   - 过滤掉 `wip`、格式微调这类噪音提交，按 `Added` / `Changed` / `Fixed` / `Breaking` 整理出可读的 **Changelog 草案**。

## 第二步：跑本地检查与 Release 构建预检
1. **跑通本地检查**：依次跑 `[项目按需配置]` 里的 `typecheck`、`lint`、`test`；**任何一项失败立刻中止并汇报报错，不要跳过**。
2. **验证 Release 构建**：跑 Release 构建命令，确认能正常打包（记录产物体积和路径，不上传）。
3. **安全自检**：
   - 确认待发布代码和产物里没有混入 `.env`、硬编码 API Key / Token、Keystore 密码或 `screenshots/_tmp/` 这类临时文件。
   - 核对版本文件里的 `versionName` / `versionCode`（或 `version`）更新规则。

## 第三步：发版前人工确认（必须停手等待）
前两步全通过后，**停手**并输出以下《发版确认单》：

### 发版确认单（等待确认）
- **发布分支 & HEAD**：`<branch>` @ `<short-sha>`（远端同步状态）
- **版本变更**：`<last_tag>` → **`<target_version>`**
- **将修改的文件**：`<版本配置文件清单>`、`CHANGELOG.md`
- **本地检查与构建**：`typecheck` ✅ · `lint` ✅ · `test` ✅ · `Release 构建` ✅（附产物体积/路径）
- **安全自检**：凭据 / 敏感文件 / 临时目录检查 ✅
- **Changelog 草案**：
  > （完整贴出拟写入的本次更新说明）
- **确认后将执行的操作**：
  1. 更新版本号与 `CHANGELOG.md`，提交 `chore(release): <target_version>`
  2. 打带注释的 Tag：`git tag -a <target_version> -m "Release <target_version>"`
  3. 推送分支与 Tag：`git push origin <branch> --follow-tags`
  4. 执行发布命令：`<具体命令或“无（仅打 Tag / 手动上传）”>`

> 请核对以上信息。如需改版本号或调整 Changelog 直接告诉我；没问题请回复 **“确认发版”**。

## 第四步：确认后执行与收尾（仅收到“确认发版”后执行）
1. **写版本并提交**：更新版本文件与 `CHANGELOG.md`，提交 `chore(release): <target_version>`。
2. **打 Tag 并推送**：打 annotated `git tag` 并执行 `git push origin <branch> --follow-tags`。
3. **执行发布**：跑确认单里列明的发布命令（失败立刻停手汇报，不要盲目重试或 `--force` 强推）。
4. **收尾汇报**：给出最终 Tag、Commit SHA、发布链接/产物路径，并提醒按需更新 `docs/ROADMAP.md`。
```

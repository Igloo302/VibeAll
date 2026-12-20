# AGENTS.md 路由块（模板）

把下面**整块**（含首尾注释标记）粘贴进你项目根目录 `AGENTS.md` 的末尾。不要改动注释标记本身，升级/卸载时靠它们定位。

使用前把尖括号占位符换成实际值：`<VAULT_PATH>` 换成你的 Obsidian vault 绝对路径（不用 vault 就删掉 writing 那几行）。

<!-- vibeall:route -->
## VibeAll 盲跑路由（受控块，勿手改标记）

> 本块由 VibeAll 生成。**项目原有规则优先**：与本块冲突时，按「人类当前指令 > 项目安全/数据红线 > 项目既有 AGENTS.md > 本块」执行，并指出冲突。本块只决定「何时跑哪个确定性脚本」，不覆盖项目自己的技术选型与流程。

### 何时触发

- **coding**：任务涉及改代码、加功能、修 bug、重构、动构建/依赖/配置。纯问答、只读解释不触发。
- **writing**：任务涉及写文章、笔记、报告、公众号稿，或要写入 Obsidian vault。改写一句聊天回复不触发。

### coding 的三个调用点

1. **改前 checkpoint**（动源文件之前）：
   `node .vibeall/core/scripts/checkpoint.mjs --files <逗号分隔的待改文件> [--command "<拟执行命令>"]`
   - `risk=HIGH` 时先把 `reasons` 告诉用户，等确认再改。
   - 需要回滚：`--restore <snapshot_id>`。
2. **交付前 verify**（说「改完了/可以看了/提交了」之前）：
   `node .vibeall/core/scripts/verify.mjs --files <逗号分隔文件>`（不传则取 git diff）
   - `red` 非空不许交付；`yellow` 逐条判断并在回复说明。
3. **四态 state-gate**（改动涉及 UI 文件、交付前）：
   `node .vibeall/core/scripts/state-gate.mjs --files <UI 文件>`
   - `missing` 非空就补分支或说明该态不适用；提醒挂 `?vibe_state=loading|empty|error` 调试开关。

**计划门**：预计改 ≥3 个文件，或触碰鉴权/支付/数据库 Schema/CI/环境变量/外部契约时，先出「批准卡片」等用户回「批准」，再动手。

### writing 的三个调用点

1. **下笔前 vault-index**：
   `node .vibeall/core/scripts/vault-index.mjs --vault <VAULT_PATH> --topic "<关键词>"`
   - 用返回的精确 `[[双链名]]` 引用；`cold_start=true` 时先提示素材不足。
2. **草稿后 prose-lint**：
   `node .vibeall/core/scripts/prose-lint.mjs --file <草稿路径>`
   - 套话、结构异常、无来源数据逐条处理，不要只删词。
3. **落盘前 vault-lint**（写入/覆盖 vault 笔记之前）：
   `node .vibeall/core/scripts/vault-lint.mjs --vault <VAULT_PATH> --file <目标笔记>`
   - 修 YAML 问题与 `links.broken` 断链；保留 `unknown_fields_preserved`。
   - 写入/覆盖前必须出 **diff 预览卡**（文件、备份、frontmatter、双链、增删行、预览），用户确认后再写。

### 问答纪律（硬上限 2 轮）

- 同一任务里，agent 主动追问用户的轮数**不超过 2 轮**。第 1 轮问影响体验/数据归属/费用红线的关键缺口；第 2 轮只确认执行前的批准卡片或 diff 预览卡。
- 2 轮后仍不确定的，选保守默认值并在回复里写明假设，继续做；不要用提问代替判断。
- 脚本退出码 `2`（自身错误）不是提问理由：贴 stderr，用等价手动动作兜底，并注明「盲跑脚本未生效」。

### 脚本约定

- 路径以项目根为基准，零依赖 Node 20+。
- stdout 是 JSON，stderr 是人话摘要。退出码：`0=通过 / 1=发现问题 / 2=脚本自身错误`。
- 不要修改 `.vibeall/core/`；自定义规则放 `.vibeall/custom/`。

<!-- /vibeall:route -->

---
name: vibeall-blindrun-coding
description: 盲跑骨架的编码 skill。当用户让 agent 改代码、加功能、修 bug，且项目里存在 .vibeall/ 与 AGENTS.md 路由块时触发。三个确定性脚本分别守住「改前存档」「交付前核验」「四态门禁」，agent 只负责判断与调度，不手写检查逻辑。计划门（≥3 文件或触碰红线）必须先出批准卡片，用户点头才动手。
---

# VibeAll 盲跑 · Coding

你在一台已经把 `blindrun/.vibeall/` 拷进项目的机器上工作。本 skill 只规定三件事：**什么时候跑哪个脚本、脚本结果怎么读、脚本挂了怎么办。** 写代码、做 review、Worktree 隔离这些执行动作，优先用项目已装的成熟 skill/工具；没有就用本页兜底流程。

脚本路径统一以项目根为基准：`.vibeall/core/scripts/<name>.mjs`。所有脚本都是零依赖 Node 20+，JSON 走 stdout，人话摘要走 stderr，退出码 `0=通过 / 1=发现问题 / 2=脚本自身错误`。

## 三个硬动作

### 1. 改前存档：checkpoint

**触发时机**：动任何源文件之前。属于 Fast-Track 的小改也要跑；触碰鉴权/支付/数据库/CI 的改动必须先跑并看 `risk`。

```bash
node .vibeall/core/scripts/checkpoint.mjs --files src/a.js,src/b.tsx
# 拟执行高危命令时把命令也带上，让脚本判风险
node .vibeall/core/scripts/checkpoint.mjs --files src/db.ts --command "npx prisma migrate deploy"
```

读法：
- `risk=HIGH` → 先把 `reasons` 原样念给用户，等确认再改。不要自己替用户决定「这个 rm -rf 没事」。
- `backed_up` 缺了你打算改的文件 → 补进 `--files` 重跑，或确认它是新建文件。
- 改坏了要回滚：`node .vibeall/core/scripts/checkpoint.mjs --restore 003`。

**agent 判断分工**：脚本只负责备份与规则命中；「这个 HIGH 是否可接受」「要不要先写 Spec」由 agent 结合上下文判断，并把判断和理由告诉用户。

### 2. 交付前核验：verify

**触发时机**：声称「改完了 / 可以看了 / 提交了」之前，必须跑一次。不要用肉眼代替。

```bash
node .vibeall/core/scripts/verify.mjs --files src/a.js,src/b.tsx
# 不传 --files 时默认取 git diff 的文件
node .vibeall/core/scripts/verify.mjs
```

读法：
- `red` 非空 → **不许交付**。逐条修掉或明确向用户说明为何是误报（例如测试夹具里的假 token），修完重跑。
- `yellow` → 逐条判断：真问题就修，上下文证明无害就向用户说明一句。
- `green` → 已通过的检查（typecheck/build），可以引用。
- 脚本会跑 `package.json` 里的 `typecheck` / `build`（各 60s 超时）；没定义就跳过并在 stderr 说明。

**agent 判断分工**：脚本给证据（file/line/message），不给结论。哪条 red 是必须修的、哪条 yellow 是夹具噪音，由 agent 判断并在回复里写清。

### 3. 四态门禁：state-gate

**触发时机**：这次改动涉及 UI 文件（组件、页面、样式相关渲染）时，交付前跑。纯后端/脚本改动不用跑。

```bash
node .vibeall/core/scripts/state-gate.mjs --files src/components/List.tsx
```

读法：
- `missing` 里有 `empty` / `error` / `loading` / `truncation` → 回代码补分支，或在 Spec/回复里说明为什么该态不适用。
- `vibe_state_switch=false` → 提醒用户挂 `?vibe_state=loading|empty|error` 调试开关；非 UI 文件脚本会降级输出 `boundary_checklist`，按清单自检。
- 静态扫描只能证明「有分支字样」，不能证明「分支真的对」。最终仍要肉眼点一遍四态。

## 计划门：先出批准卡片，再动手

满足任一条件即进入计划门，**禁止直接改代码**：

- 预计触及 ≥3 个文件；
- 触碰鉴权/安全、支付/计费、数据库 Schema/Migration、CI/部署/环境变量、外部契约；
- 用户已在抱怨「改 A 坏 B」「老是忘」「在同一个报错里兜圈子」。

计划门流程：

1. 先跑 `checkpoint --files <预计改动文件>`，拿到风险与快照号。
2. 在聊天里输出**批准卡片**（不是长文）：

```
### 计划门 · 待批准
- 目标：<一句话>
- 改动文件：<列表，标注新增/修改>
- 关键判断：<为什么这么做，替代方案为何不选>
- 风险：<checkpoint 的 risk / reasons，或红线触碰点>
- 验收：verify 全绿 + state-gate 四态齐（若涉及 UI）
- 回滚：checkpoint <snapshot_id>
回复「批准」后开始；回复修改意见则先改计划。
```

3. 用户明确批准后才改。批准后不再重复问；计划变更要重新出卡片。

## 失败兜底

- 脚本退出码 `2`（自身错误）：把 stderr 原文贴给用户，**不要自己改脚本**，也不要用「大概没问题」跳过。可用等价手动动作兜底：checkpoint 失败就手动 `cp` 备份；verify 失败就手动跑 typecheck 并逐项看 diff。
- Node 版本 <20 或脚本无法执行：告知用户，退回人工检查清单（读 diff、跑项目自己的检查命令），并在回复里注明「盲跑脚本未生效」。
- 项目没有 `package.json` / 不是 git 仓库：脚本会降级（跳过编译检查、直接备份文件），不算失败。

## 组合推荐

- **Superpowers**：管执行动作——头脑风暴、写计划、Worktree 隔离、子 Agent 编码与审查、收尾。装了就用它当执行层。
- **GitHub Spec Kit / OpenSpec**：管 Spec 的生成、结构化与归档。项目已有其一在跑时，不要叠第二套。
- **VibeAll 盲跑管什么**：判断与验收——什么时候跑 checkpoint/verify/state-gate、red/yellow 怎么判、计划门何时开、P0 与四态的验收口径。执行交给上面的工具，VibeAll 不重复造轮子；调不到时用本页兜底流程。

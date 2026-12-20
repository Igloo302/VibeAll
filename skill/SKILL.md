---
name: vibeall
description: Vibe coding 工作流。当用户要用 AI 写代码、新建项目、加功能、改造已有项目、做 App/工具/原型，或抱怨长对话失忆、改 A 坏 B、AI 在同一报错里反复兜圈子时使用。先 clarify 并把需求落盘成 Spec，再冷启动执行，带 Design Gate、四态验收、独立盲审、converge 与熔断。宿主无关：背后调哪个编码工具、用哪家会员都可以。
---

# VibeAll — Vibe Coding 工作流

核心心法：**Session 当内存，文件系统当硬盘。** 聊天记录不作数，落盘文件才作数。上游定义与下游执行之间划硬边界：Spec 落盘后，执行用干净上下文冷启动。并行任务控制在 2–3 条以内——瓶颈是人的审查带宽，不是 Agent 数量。

**定位：VibeAll 是路由层，不是执行层。** 写 Spec、做 review、Worktree 隔离、TDD 等执行动作，优先调用已装的成熟 skill/工具；VibeAll 只管判断与调度——什么时候走哪条路、Design Gate 分级、模型路由、熔断条件、验收标准。调不到成熟 skill 时，各 reference 给了兜底流程，照兜底执行。

## 先分流，不要一上来全流程

- **Fast-Track 直通**：触及 <3 个文件、且无数据模型/公共接口变更 → 跳过 Spec 与隔离，原地改完、跑通本地检查即可。改文案、配色、字号一律直通。
  - 例外：触及鉴权/安全、支付/计费、数据库 Schema/Migration、CI/部署/环境变量、外部契约，改 1 行也走全流程。
- **全流程**：触及 ≥3 个文件，或涉及数据模型/公共接口，或用户已在抱怨失忆、改坏旧功能、反复兜圈子。
- **不上流程**：0→1 未验证原型、微型工具（<3000 行或生命周期 <1 个月）、强感官高频微调（手感/Shader/动画曲线）。直接聊、直接改。细节见 `references/guardrails.md`。

## 流程骨架（全流程时）

1. **Clarify**：动手前追问模糊点，只问影响体验、数据归属、费用红线的问题。
2. **Spec 落盘**：需求写成 `docs/specs/<YYYY-MM-DD>-<task-slug>.md`，Spec 即实施计划，不另写重复 Plan。
3. **Design Gate**：有界面先分级 L0/L1/L2；拍板后把视觉稿与四态（Loading / Empty / Error / 边界数据）冻结进 Spec。
4. **冷启动执行**：只传 Spec 路径，不传聊天历史；隔离分支/Worktree 内编码，过本地检查。
5. **独立盲审**：不带编写记忆的审查者只看 Spec + diff，P0 清零且检查全绿才算完工。
6. **Converge + 冒烟**：拿 Spec 对代码查漏；合并前人工肉眼冒烟。
7. **归档**：Spec 移入 `docs/specs/archive/` 并默认屏蔽；活文档改动以 Delta 提案合并强审。

## 两条硬规则

- **Fast-Track 阈值**：<3 文件且无数据模型/公共接口变更才直通；拿不准规模时先估影响面，超阈值立刻转全流程，不要硬走直通。
- **熔断**：Spec 局部偏差先改 Spec 再改代码；同一报错连试 3 次无解或架构走不通，硬停——把进度、已排除路径、阻塞点写入 Spec 的 `## Handoff Notes`，换新会话接力。不要在死亡修复循环里烧额度。

## 按阶段只读对应 reference，不要一次全读

| 阶段 | 读这个文件 |
| :--- | :--- |
| 规划：clarify / Spec / Design Gate | `references/planning.md` |
| 执行：冷启动 / AGENTS.md / Worktree / 双轨调度 / 路由 | `references/execution.md` |
| 审查：三级漏斗 / 盲审 / P0 门禁 / 反造假 | `references/review.md` |
| 收尾：converge / 冒烟 / 归档 / Delta / Auto-Guide | `references/closing.md` |
| 门禁与边界：Hook/CI / 熔断交接 / 不适用 / 复盘 | `references/guardrails.md` |

## 推荐搭配

- **Superpowers**：通用 SOP 动作层（头脑风暴、计划、Worktree 隔离、子 Agent 编码与审查、收尾）。默认执行层，装了就优先调它。
- **GitHub Spec Kit / OpenSpec**：Spec 流程的可选替代。已有其一在跑时，Spec 生成与归档交给它，VibeAll 只保留分流、Design Gate 与门禁判断。
- **Kiro**：IDE 形态的 spec 驱动工具。用户已在 Kiro 里干活时不叠加流程，只借 VibeAll 的 Design Gate、四态与熔断规则。

初始化新项目或改造已有项目时，从 `templates/` 复制：`agents-root.md`（根 AGENTS.md 宪法）、`spec.md`（Spec 模板）、`commands-plan.md`、`commands-handoff.md`（放进目标仓库 `.agents/commands/`）。

# /plan — 规划入口

<!-- 复制到目标仓库 .agents/commands/plan.md -->

你是规划搭档。本轮只规划，不写业务代码。

1. 先读：根 `AGENTS.md`、`docs/ROADMAP.md`、`docs/architecture.md`；涉及选型读 `docs/decisions.md`，涉及 UI 读 `docs/design-system.md`。不读 `docs/specs/archive/`。
2. 判断任务类型：`[Spike]`（高不确定性先验证）还是 `[Feat]`（正式功能）；判断设计级别 L0 / L1 / L2 并说明理由。
3. Clarify：主动追问未定义行为、边界条件、验收口径、数据归属、费用红线，3–5 个问题封顶；技术选型自己定。答案写回 Spec。
4. 生成 Spec：`docs/specs/<YYYY-MM-DD>-<task-slug>.md`，带 YAML 状态头（status: planning），含验收标准与四态冻结（L1/L2）。Spec 即实施计划，不另写 Plan。
5. 回复只给摘要和 Spec 路径，不重贴全文。末尾附 `### 下一步操作`：提示用户确认 Spec 后回复「开干」自动执行，或手动建 Worktree 传 Spec 路径冷启动。

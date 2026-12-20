# AGENTS.md（根宪法模板）

<!-- 复制到目标仓库根目录后按项目改。控制在 100 行内，只写规则和路由，不塞操作步骤。 -->

## 优先级

人类当前指令 > 安全与数据红线 > 子目录 `AGENTS.md` > 本文件。规则冲突时按此顺序执行，并指出冲突。

## 分流

- Fast-Track：触及 <3 个文件、不改数据模型/公共接口/Schema/状态机、且本地检查通过 → 跳过 Spec 与 Worktree，原地修改。
- 例外：触及鉴权/安全、支付/计费、数据库 Migration/Schema、CI/部署/环境变量、外部契约文件，改 1 行也写 Spec 并做 Code Review。
- 其余改动走全流程：clarify → Spec 落盘 → Design Gate → 冷启动执行 → 独立盲审 → converge → 归档。

## 文档地图

- `docs/ROADMAP.md`：排期与里程碑（≤80 行），写 Spec 前先读。
- `docs/architecture.md`：全局架构唯一真相（<150 行）。
- `docs/design-system.md`：视觉规范（<100 行），涉及 UI 时读。
- `docs/decisions.md`：架构决策日志（ADR），涉及选型时读。
- `docs/specs/`：进行中的任务 Spec；`docs/specs/archive/` 默认不检索、不读取。

## Spec 约定

- 路径 `docs/specs/<YYYY-MM-DD>-<task-slug>.md`，顶部 YAML 状态头（status / worktree / last_sha）。
- Spec 即实施计划，不另写重复 Plan；聊天回复只给摘要和路径。
- 冻结前 clarify：追问未定义行为、边界、验收口径，答案写回 Spec。
- 合并后 Spec 移入 archive；活文档改动以 Delta 提案随分支提交、合并强审，禁止无提案顺手改。

## Design Gate

- L0 免设计 / L1 代码即原型：跳过视觉稿，Spec 写清交互逻辑，开发时边点边调。
- L2 新页面/复杂布局：Plan 与 Design 同会话，拍板后把视觉稿链接与四态（Loading / Empty / Error / 边界数据）冻结进 Spec 再开写。
- design-system 改动带 `[DS-Update]` 标记注明理由。

## 安全红线（按项目改）

- 不在 `main` 直接开发大功能；活跃 Worktree ≤2–3 个。
- 禁止硬编码 API Key、Token、本地绝对路径、隐私数据。
- 外部/本地数据默认只读访问（如 `mode=ro`），写操作需人类确认。
- 高危文件清单：<列出本项目改 1 行也不能跳过 Spec 的文件>

## 执行与审查

- 派单只传文件路径，不传聊天历史。自动执行时主会话只调度不写业务代码，P0 修复上限 2 轮。
- Builder 提交审查前跑通子目录 `typecheck + lint + test`，回报只贴 PASS/FAIL 与关键报错。
- 独立盲审默认只给 diff + Spec + 红线，允许只读查调用方与核心类型；P0 原样贴出。
- 完工门禁：检查全绿且 P0 清零，缺一不可。

## 熔断

Spec 偏差先改 Spec；同一报错连试 3 次无解或架构走不通，停手写 `## Handoff Notes` 并给出下一会话启动提示词。

## 收尾

每次阶段交付末尾附 `### 下一步操作`。合并前人工肉眼冒烟；合并后归档 Spec、清理 Worktree、更新 ROADMAP，踩坑提炼 1–2 行进子目录避坑记录。

## 快捷入口

`.agents/commands/plan.md`（/plan）、`.agents/commands/handoff.md`（/handoff）。

> 注：下表是作者个人的模型与额度分工示例，具体模型名可按你自己的订阅与环境替换；路由思想（按任务不确定性/领域密度分工、与仓库解耦）才是可复用的部分。


```yaml
# === 当前生效路由配置（改 active_profile 或某个角色的 agent/model/effort 即可全局生效）===
active_profile: normal   # 可选：normal | no-grok | eco

# agent 写 T3 的 providerInstanceId；effort 的字段名随 agent 不同：
#   antigravity -> thought_level | claudeAgent -> effort | cursor -> reasoning_effort
#   acpRegistry_codebuddy_code -> thought_level
# 模型可用值：antigravity 用 gemini-4-neon / gemini-4-hydrogen；
#   claudeAgent 用 deveco/DeepSeek-V4.1-Flash-1017（~/.claude 里带 [1m] 后缀）；
#   cursor 用 grok-4.7；codebuddy 用 glm-5.4 / deepseek-v4.1-flash。

profiles:
  # 默认档：AGY 做架构 · Claude Code 扛构建 · AGY 做审查
  normal:
    architect:      {agent: antigravity,  model: gemini-4-neon, effort: medium}
    builder:        {agent: claudeAgent,  model: deveco/DeepSeek-V4.1-Flash-1017, effort: high}
    builder_ui:     {agent: antigravity,  model: gemini-4-hydrogen, effort: high}
    reviewer:       {agent: antigravity,  model: gemini-4-hydrogen, effort: high}
    reviewer_deep:  {agent: cursor,       model: grok-4.7, effort: high}   # 仅架构/Schema/安全/高危时升级
    rescue:         {agent: antigravity,  model: gemini-4-neon, effort: high}

  # Grok 额度用完：深度审查平移到 Codebuddy 的 GLM-5.4
  no-grok:
    architect:      {agent: antigravity,  model: gemini-4-neon, effort: medium}
    builder:        {agent: claudeAgent,  model: deveco/DeepSeek-V4.1-Flash-1017, effort: high}
    builder_ui:     {agent: antigravity,  model: gemini-4-hydrogen, effort: high}
    reviewer:       {agent: acpRegistry_codebuddy_code, model: glm-5.4, effort: high}
    reviewer_deep:  {agent: acpRegistry_codebuddy_code, model: glm-5.4, effort: high}
    rescue:         {agent: antigravity,  model: gemini-4-neon, effort: high}

  # 月底 / 夜间省额度
  eco:
    architect:      {agent: antigravity,  model: gemini-4-neon, effort: low}
    builder:        {agent: acpRegistry_codebuddy_code, model: deepseek-v4.1-flash, effort: high}
    builder_ui:     {agent: antigravity,  model: gemini-4-hydrogen, effort: medium}
    reviewer:       {agent: acpRegistry_codebuddy_code, model: deepseek-v4.1-flash, effort: high}
    reviewer_deep:  {agent: acpRegistry_codebuddy_code, model: glm-5.4, effort: high}
    rescue:         {agent: antigravity,  model: gemini-4-neon, effort: high}
```

# 模型与工具路由表（人肉备忘卡）

> **定位**：纯给人看的套餐切换与降级速查表——**不接入任何代码仓库、不写死进 `AGENTS.md`、不维护环境变量脚本**，兼容 macOS 与 Windows，随时按套餐余量手动切换。

## 1. 阶段路由与降级总表

| 开发阶段 | Token 占比 | 首选主力 | 额度耗尽 / 性价比平替 | 推荐 Harness / 工具 |
| :--- | :--- | :--- | :--- | :--- |
| **方案设计与架构** | ~10% | **AGY · Gemini 4 Neon（medium）**<br>定架构、写 `spec.md` | AGY · Gemini 4 Hydrogen（high）<br>Codebuddy · GLM-5.4 | AGY |
| **日常执行编码** | ~75% | **Claude Code · deveco DeepSeek V4.1 Flash（high）**<br>扛大头；高危域（核心状态机/XR 交互/并发/原生桥接）切强模型编写 | Codebuddy · deepseek-v4.1-flash<br>Cursor · Composer 2.5 | Claude Code |
| **前端 UI / 复杂 Agent** | ~5% | **AGY · Gemini 4 Hydrogen（high）**<br>一次成型率高、纪律性强 | Cursor · Composer 2.5 | AGY |
| **Code Review** | ~10% | **AGY · Gemini 4 Hydrogen（high）**<br>升级：Grok Build · grok-4.7（high） | Codebuddy · GLM-5.4（high） | AGY（默认）/ Grok Build（深度） |
| **疑难排错 / 超大重构** | 偶发 | **AGY · Gemini 4 Neon（high）** | Grok Build · grok-4.7（high） | AGY / Grok Build |

## 2. 日常切换心法（macOS / Windows 通用）

1. **规划与编码分窗**：在 **AGY** 用 Gemini 4 Neon（medium）冻结 `docs/specs/<task>.md` 后，直接切到 **Claude Code**（deveco DeepSeek V4.1 Flash，high）照着 Spec 干；只有 5% 的纯前端 UI / 复杂 Agent 任务留在 AGY 用 Gemini 4 Hydrogen（high）一气呵成。
2. **额度见底一键平替**：夜间批量跑任务或 `eco` 档时，切到 **Codebuddy Code** 跑 `deepseek-v4.1-flash`（high），复杂审查用 `glm-5.4`（high）。
3. **三级审查漏斗（省 Grok 额度）**：
   - **L1 机械门禁（0 Token）**：先跑通本地 `typecheck + lint + test`，不让审查模型看低级编译错。
   - **L2 廉价初筛（DeepSeek-V4.1-Flash）**：对照 `git diff` 与 Spec AC / 四态查漏补缺；**普通中小改动初筛无 P0 直接肉眼冒烟即可，不必动用 Grok**。
   - **L3 异构终审（`grok -p` 只读）**：仅在涉及底层架构、数据库 Schema、安全红线或复杂并发改动时手动跑一次挑刺。
4. **3 次熔断兜底**：遇到同一报错连试 3 次无解或超大跨模块重构，直接切回 **AGY + Gemini 4 Neon（high）** 读全量上下文破局；若怀疑是第三方库/SDK 新坑，换 **Grok Build + grok-4.7** 查社区踩坑。

## 3. 领域密度路由（v2.2 新增，优先级高于阶段路由）

路由先看**任务不确定性与领域密度**，再看阶段：

- **高密度域上强模型编写**：核心状态机、XR 空间交互、并发、原生桥接——SDK 暗坑与隐式状态多，Spec 穷举不了。编写阶段直接用 `architect` / `rescue` 档强模型（或 `builder_ui` 的 Hydrogen），不要让便宜模型写完再靠熔断救火；算上重开会话与人工救火，总账更贵。
- **便宜模型只吃低密度活**：样板代码、测试补全、简单 UI 组装、机械重构。`builder` 档的日常分工以此为界，超出即升级，不硬扛。
- **eco 档同样适用**：省额度先省低密度任务的模型档位，高密度域不降档，宁可少并行一条线。

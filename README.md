# VibeAll

VibeAll is a script-backed anti-footgun kit for AI creation, assembled per project type — deterministic checks and acceptance gates installed on demand into your existing agent workflow, with curated skill-combo recommendations.

一套 vibe coding 工作流的田野笔记。不是最佳实践，是一个人在真实项目里踩坑后稳定下来的版本，v2.2。

先把边界写死，免得误用：作者是单人开发者，同时维护多个个人项目（App、XR、桌面工具），手里有多个 AI 订阅额度池。这套流程已在真实项目落地，但样本就是这些；团队场景、多人协作同一份 Spec 的情况没有验证过。

## 解决什么问题

长对话失忆和人肉搬运。刚开对话时 AI 逻辑清晰，聊到第 20 轮、跨了三个模块，它开始遗忘早期规范、改 A 坏 B、在同一个报错里兜圈子。主流规范大多是纯工程师视角，只管代码稳不稳，不管 UI/交互长什么样。

VibeAll 的核心就一句：**Session 当内存，文件系统当硬盘。** 上游把需求与设计聊透、落盘成 Spec，下游编码冷启动只认文件，不认聊天记录。再加上设计门禁（Design Gate）、盲审、熔断，把非确定性的模型关进相对确定的流水线。

## 定位：路由层，不是执行层

VibeAll 不重新发明执行动作。写 Spec、做 review、Worktree 隔离、TDD 这类事，优先调用已装的成熟 skill/工具；VibeAll 只管判断与调度——什么时候走哪条路（Fast-Track 还是全流程）、Design Gate 怎么分级、模型怎么路由、什么条件熔断、验收标准是什么。调不到成熟 skill 时，每个阶段的 reference 里都写了兜底流程，照兜底执行也能跑通。

## 两种使用状态

同一套方法论，两种封装，看你怎么用 AI：

1. **项目内改造**：把规则装进项目仓库——三层 `AGENTS.md`（根宪法 <100 行、子目录模块层、通用 SOP 层）、`.agents/commands/` 快捷入口、Spec 归档隔离。适合直接在编码 Agent（Claude Code、Codex、Antigravity 等）里干活的人。用 `prompts/` 里的提示词套件一键初始化或改造已有项目。
2. **Personal Agent Skill**：把整套流程封装成一个 Skill，装进你的 personal agent。之后你只跟 personal agent 说话，它背后调哪个编码工具、用哪家的会员，都不重要。见 `skill/`：主文件 `SKILL.md` 一页纸，细节按阶段拆在 `skill/references/` 按需加载，初始化模板在 `skill/templates/`。

## 适合谁

中等小白：知道用 Skill、会装东西、能看懂大概的 diff 或至少会肉眼验收界面，但不想深陷代码细节。纯小白（完全不懂代码、不会装工具）建议等平台把这套流程内置；资深工程师大概率已有自己的体系，挑有用的零件拿走即可，比如 Design Gate 和四态冻结。

## 推荐搭配

- **Superpowers** — 通用 SOP 动作层：头脑风暴、计划、Worktree 隔离（using-git-worktrees）、子 Agent 编码与审查、收尾。默认执行层，装了就优先调它，VibeAll 在其上做路由判断。
- **GitHub Spec Kit / OpenSpec** — Spec 流程的可选替代：项目里已有其一在跑时，Spec 生成与归档交给它，VibeAll 只保留分流、Design Gate 与门禁判断，不叠两套 Spec 流程。
- **Kiro** — IDE 形态的 spec 驱动工具：已在 Kiro 里干活时不叠加整套流程，只借 VibeAll 的 Design Gate、四态冻结与熔断规则。

## 目录导览

- `docs/vibe-coding.md` — 方法论全文：核心心法、三层 AGENTS.md、Design Gate、硬机制、双轨调度、适用边界与复盘表
- `docs/model-routing.md` — 模型与工具路由表（作者个人示例，可替换；思想是按任务不确定性/领域密度分工、与仓库解耦）
- `docs/vibe-pm.md` — Vibe PM：面向 vibe coding 时代的 AI PM 自主工作流（上游定方向，下游交 Vibe Coding 落地）
- `prompts/vibe-coding/` — 提示词套件：01 新项目初始化、02 已有项目改造、03 补齐 Design System、04 工作流升级、05 发布命令模板
- `prompts/vibe-pm/` — PM 提示词套件：01 新产品工作区初始化、02 已有产品项目接入、03 定时巡检与无头自动化
- `skill/SKILL.md` — Personal Agent Skill 主文件（渐进式披露：一页纸骨架 + 分流与硬规则）
- `skill/references/` — 按阶段加载的细节：planning / execution / review / closing / guardrails
- `skill/templates/` — 可直接复制的模板：根 AGENTS.md 宪法、Spec、/plan、/handoff

## 72 小时盲跑骨架（blindrun/）

`blindrun/` 是一套**手动落盘的观察装置**：把 `.vibeall/` 拷进你的项目、把路由块贴进 `AGENTS.md`，然后看 agent 会不会在正确时机**自己**触发确定性脚本。它不装东西、不改项目结构，只验证「文档路由能不能驱动自主触发」这一件事。

- 两条 skill（coding / writing）、六个零依赖 Node 20+ 脚本：改前存档、交付前核验、UI 四态门禁；下笔前检索、草稿后体检、落盘前校验。
- 5 个盲跑任务 + 4 条判据（自主触发 ≥4/5、真缺陷拦截 ≥2 且误报 <20%、15 分钟见效且问答 ≤2 轮、第 3 天零绕过）。
- 安装器（scan / apply / uninstall）不在本阶段，见 [`blindrun/README.md`](./blindrun/README.md)。

## 不该用的场景

仪式有成本。这四类情况别上全套流程：

- 0→1 方向未验证的原型 / 一次性脚本：核心假设没跑通，冻结 Spec 是给错误方向浇水泥
- 微型工具（总代码量 <3000 行或生命周期 <1 个月）：整个仓库装得进一次上下文，流程纯属杀鸡用牛刀
- 强感官高频微调（XR 手感、Shader、动画曲线）：依赖秒级「改-看-调」闭环，冷启动与评审循环毁心流
- 触及 <3 个文件的日常修复：走 Fast-Track 直通车，不开 Spec

## 版本

v2.2（2026-12-20）。本轮修订依据一次三路核实（强模型评审 + 社区实测 + 中文社区现状）：Fast-Track 放宽、活文档改 Delta 提案、Reviewer 开放只读视野、模型路由改按领域密度、新增确定性门禁层与 clarify/converge、补适用边界与复盘表。

MIT License。拿去用，改成你的。

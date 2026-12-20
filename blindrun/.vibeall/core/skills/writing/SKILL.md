---
name: vibeall-blindrun-writing
description: 盲跑骨架的写作 skill。当用户让 agent 写文章、笔记、公众号稿、报告，且项目里存在 .vibeall/ 与 AGENTS.md 路由块时触发。三个确定性脚本分别守住「下笔前检索」「草稿后体检」「落盘前校验」，agent 负责判断与改稿，不手写检查逻辑。涉及写入 Obsidian vault 时必须先出 diff 预览卡，用户确认后才落盘。
---

# VibeAll 盲跑 · Writing

你在一台已经把 `blindrun/.vibeall/` 拷进项目的机器上工作。本 skill 只规定三件事：**什么时候跑哪个脚本、脚本结果怎么读、脚本挂了怎么办。** 调研、成稿、润色这些执行动作，优先用项目已装的写作 skill/工具；没有就按本页流程来。

脚本路径统一以项目根为基准：`.vibeall/core/scripts/<name>.mjs`。零依赖 Node 20+，JSON 走 stdout，人话摘要走 stderr，退出码 `0=通过 / 1=发现问题 / 2=脚本自身错误`。

## 三个硬动作

### 1. 下笔前检索：vault-index

**触发时机**：开始写任何要引用既有知识的稿子之前。先看库里有什么，避免重复造轮子、避免引用不存在的笔记。

```bash
node .vibeall/core/scripts/vault-index.mjs --vault ~/Vault --topic "支付 重试"
```

读法：
- `top_notes` 给出 Top5 相关笔记和精确 `[[双链名]]`。正文引用时**用脚本给的名字**，不要自己猜别名写法。
- `cold_start=true`（笔记 <3）→ 先告诉用户「库里素材不够」，建议先沉淀再成稿，不要硬编。
- 命中为空 → 说明主题在库里没有积累，向用户确认是新建主题还是换关键词。

**agent 判断分工**：脚本按关键词打分排序，不理解语义。哪几篇真的该读、哪些只是字面命中，由 agent 判断；读完再动笔。

### 2. 草稿后体检：prose-lint

**触发时机**：初稿写完、给用户看之前。每一次都跑，不要凭感觉。

```bash
node .vibeall/core/scripts/prose-lint.mjs --file drafts/post.md
```

读法：
- `cliches`：AI 套话（总而言之/值得注意的是/赋能/一把双刃剑/在当今……时代等）。逐条改写成人话，不要只删词。
- `structure`：加粗密度过高、段落长度过于均一。按提示拆句、调节奏。
- `unsourced_data`：百分比/年份/「研究表明」同段没有来源。补链接或改成不确定表述。
- `yellow` 是建议不是禁令：引用体、清单体可以合理保留；保留时向用户说明原因。

**agent 判断分工**：脚本只标位置和类型；「这句是不是套话」「这个数据有没有来源」由 agent 结合上下文判断并改写。

### 3. 落盘前校验：vault-lint

**触发时机**：要把稿子写进 Obsidian vault（新建或覆盖既有笔记）之前。**必须**先跑，再走 diff 预览卡。

```bash
node .vibeall/core/scripts/vault-lint.mjs --vault ~/Vault --file ~/Vault/支付重试.md
```

读法：
- `frontmatter.issues` 非空（Tab 缩进、重复字段、引号未闭合等）→ 先修 YAML 再落盘。脚本保守解析，`unknown_fields_preserved` 里的字段一律保留，不要删。
- `links.broken` 非空 → 这些是**臆造/断链**。改成真实笔记名，或删掉链接；不要保留指向不存在笔记的双链。
- `orphans` / `reverse_link_candidates` → 孤岛笔记值得补链；候选 2–3 篇可作为「相关阅读」加进正文。
- 脚本会先把原文件备份到 `.vibeall/snapshots/vault-<时间戳>/`，落盘坏了可从这里还原。

## diff 预览卡：写入前必须确认

任何会**新建或覆盖** vault 笔记的动作，落盘前在聊天里输出预览卡，等用户确认：

```
### Diff 预览 · 待确认
- 文件：<vault 路径>（新建 / 覆盖）
- 备份：<vault-lint 返回的 backup 路径，或「新建无备份」>
- Frontmatter：<字段变化，保留的未知字段列出>
- 双链：新增 [[a]]、[[b]]；移除 [[c]]
- 正文变化：+<新增行数> / -<删除行数>
- 预览：<前 5 行或关键段落的代码块>
确认后写入；回复修改意见则先改稿。
```

用户确认后才写文件。新建笔记也走这张卡，让用户知道会落在哪里。

## 失败兜底

- 脚本退出码 `2`：贴 stderr 原文给用户，不要改脚本、不要静默跳过。手动兜底：vault-index 失败就手动搜库；prose-lint 失败就人工通读找套话；vault-lint 失败就先 `cp` 备份再写入，并在回复里注明「落盘校验未生效」。
- `--vault` 路径不存在或不是目录：向用户要正确路径，不要猜。
- 非 Obsidian 场景（纯 Markdown 目录）：vault-index/vault-lint 仍可用，只是双链与 aliases 的收益变小；按脚本输出处理即可。

## 组合推荐

- **Superpowers**：管执行动作——头脑风暴、提纲、草稿、审稿循环。装了就用它当执行层。
- **GitHub Spec Kit / OpenSpec**：管结构化写作的 Spec/大纲生成与归档；已有其一在跑就不叠第二套。
- **VibeAll 盲跑管什么**：判断与验收——下笔前查什么、草稿哪些提示必须改、断链与 YAML 问题如何处置、写入前的 diff 预览卡。执行交给上面的工具，VibeAll 不重复造轮子；调不到时用本页兜底流程。

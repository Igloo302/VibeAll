# custom/ — 用户自定义区

这个目录**升级不碰**。

- `core/` 是 VibeAll 官方内容，升级时整体覆盖，改了会丢。
- `custom/` 是你自己的：项目专属规则、补充词库、额外脚本、团队约定，放这里。

升级方式：重新拷 `core/` 覆盖旧版，`custom/` 原样保留。脚本与 skill 不知道 `custom/` 里有什么，除非你在项目 `AGENTS.md` 的路由块里显式引用。

建议放法：

- `custom/rules.md` — 项目特有红线（比 core 更严的可以，不能更松）。
- `custom/scripts/` — 你自己的确定性脚本，沿用同一约定：JSON 走 stdout、人话走 stderr、退出码 0/1/2。
- `custom/lexicon/` — prose-lint 的补充词库（如需）。

不要在这里放密钥、个人路径、账号。

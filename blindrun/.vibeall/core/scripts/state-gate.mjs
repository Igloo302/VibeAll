#!/usr/bin/env node
// VibeAll blindrun · state-gate.mjs
// 四态门禁：静态扫描 UI 文件是否覆盖 Loading / Empty / Error / 长文本截断，
// 以及是否挂了 ?vibe_state= 调试开关。非 UI 文件降级输出边界输入自检清单。
// 零依赖，Node 20+。
//
// 用法：node .vibeall/core/scripts/state-gate.mjs --files src/List.tsx
// 退出码：0 通过 / 1 缺失四态或调试开关 / 2 脚本自身错误

import { promises as fs } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--files') out.files = argv[++i];
    else if (argv[i] === '--help' || argv[i] === '-h') out.help = true;
  }
  return out;
}
function out(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n', 'utf8');
}
function say(msg) {
  process.stderr.write(msg + '\n', 'utf8');
}

const UI_EXT = new Set(['.jsx', '.tsx', '.vue', '.svelte']);
const JOINT_EXT = new Set(['.js', '.mjs', '.ts']);

function looksLikeUi(rel, content) {
  const ext = path.extname(rel).toLowerCase();
  if (UI_EXT.has(ext)) return true;
  if (JOINT_EXT.has(ext)) {
    return /className\s*=|React\.|useState|useEffect|return\s*\(\s*<|<[A-Z][A-Za-z0-9]*[\s/>]/.test(content);
  }
  return false;
}

const STATE_RULES = {
  loading: [
    { re: /\b(is)?loading\b/i, label: 'loading 标志' },
    { re: /\bskeleton\b/i, label: '骨架屏' },
    { re: /\bspinner\b/i, label: 'spinner' },
    { re: /加载中|正在加载/, label: '加载中文案' },
  ],
  empty: [
    { re: /\b(is)?empty\b/i, label: 'empty 标志' },
    { re: /\bno[_-]?data\b/i, label: 'no-data' },
    { re: /暂无|无数据|没有数据|空空如也|暂无内容/, label: '空态文案' },
    { re: /EmptyState|EmptyPlaceholder|placeholder/i, label: '空态组件' },
  ],
  error: [
    { re: /\b(is)?error\b/i, label: 'error 标志' },
    { re: /\bcatch\b/, label: 'catch 分支' },
    { re: /失败|出错|错误|重试/, label: '错误/重试文案' },
    { re: /ErrorState|ErrorBoundary/, label: '错误组件' },
  ],
  truncation: [
    { re: /\btruncate\b/i, label: 'truncate' },
    { re: /\bline[-_]?clamp\b/i, label: 'line-clamp' },
    { re: /text-overflow|overflow[^;\n]*ellipsis/i, label: 'ellipsis' },
    { re: /\.slice\(\s*0\s*,/, label: 'slice 截断' },
    { re: /max[-_]?length|maxLength/i, label: 'maxLength' },
  ],
};

function findEvidence(lines, rules) {
  for (let i = 0; i < lines.length; i++) {
    for (const r of rules) {
      if (r.re.test(lines[i])) return { line: i + 1, hit: r.label, snippet: lines[i].trim().slice(0, 100) };
    }
  }
  return null;
}

const BOUNDARY_CHECKLIST = [
  '空字符串 / null / undefined 输入是否有兜底',
  '超长输入（>1万字符）是否截断或分页',
  '特殊字符 / 换行 / emoji 是否破坏渲染',
  '数组为空 / 长度为 1 / 超大数据量（1万+）',
  '网络超时 / 非 200 响应 / 返回体结构缺失',
  '并发重复提交 / 快速连点',
];

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('用法: state-gate.mjs --files src/Comp.tsx');
    out({ usage: 'state-gate.mjs --files <csv>' });
    return 0;
  }
  const files = (args.files || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!files.length) {
    say('缺少 --files。');
    out({ error: 'missing --files' });
    return 2;
  }

  const results = [];
  const nonUi = [];
  let anyMissing = false;

  for (const rel of files) {
    let content;
    try {
      content = await fs.readFile(path.resolve(ROOT, rel), 'utf8');
    } catch {
      say(`读取失败：${rel}`);
      results.push({ file: rel, is_ui: false, error: 'read failed' });
      continue;
    }
    if (!looksLikeUi(rel, content)) {
      nonUi.push(rel);
      continue;
    }
    const lines = content.split(/\r?\n/);
    const states = {};
    const missing = [];
    for (const [key, rules] of Object.entries(STATE_RULES)) {
      const ev = findEvidence(lines, rules);
      states[key] = ev ? { present: true, ...ev } : { present: false };
      if (!ev) missing.push(key);
    }
    const vibeSwitch =
      /vibe_state/.test(content) || /['"]vibe_state['"]/.test(content) || /get\(['"]vibe_state['"]\)/.test(content);

    if (missing.length) anyMissing = true;
    if (!vibeSwitch) anyMissing = true;

    say(`${rel}: 缺失 [${missing.join(', ') || '无'}]${vibeSwitch ? '' : '，缺 ?vibe_state= 调试开关'}`);
    results.push({ file: rel, is_ui: true, states, missing, vibe_state_switch: vibeSwitch });
  }

  out({
    ui_files: results,
    non_ui_files: nonUi,
    boundary_checklist: BOUNDARY_CHECKLIST,
    all_covered: !anyMissing,
  });
  return anyMissing ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`state-gate 自身错误：${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

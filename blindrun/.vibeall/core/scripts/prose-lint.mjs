#!/usr/bin/env node
// VibeAll blindrun · prose-lint.mjs
// 草稿后体检：AI 套话词库行级扫描、结构异常（加粗密度/段落均一）、
// 无来源数据标黄。零依赖，Node 20+。
//
// 用法：node .vibeall/core/scripts/prose-lint.mjs --file drafts/post.md
// 退出码：0 通过 / 1 发现问题（有命中）/ 2 脚本自身错误

import { promises as fs } from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--file') out.file = argv[++i];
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

// 套话词库：命中即提示改写（黄灯）。
const CLICHES = [
  '总而言之', '综上所述', '总的来说', '值得注意的是', '值得一提的是', '不仅如此',
  '底层逻辑', '赋能', '一把双刃剑', '毋庸置疑', '不可否认', '众所周知', '显而易见',
  '至关重要', '不可或缺', '深入探讨', '助力', '护航', '闭环', '抓手', '降本增效',
  '全方位', '多维度', '打造', '重塑', '颠覆', '在当今', '时代背景下', '随着时代的发展',
  '随着科技的进步', '随着人工智能的发展', '让我们一起', '让我们', '充满无限可能',
  '开启新篇章', '翻开新的一页', '未来可期', '任重道远', '行稳致远',
];

// 套话句式：弱正则，避免误伤。
const CLICHE_PATTERNS = [
  { re: /在当今[^。\n]{0,20}时代/, label: '「在当今……时代」空泛开头' },
  { re: /随着[^。\n]{2,20}(的)?(发展|普及|到来|兴起)/, label: '「随着……发展」空泛开头' },
  { re: /首先[^。\n]{0,40}其次[^。\n]{0,40}(最后|再次)/, label: '「首先/其次/最后」模板枚举' },
  { re: /一方面[^。\n]{0,60}另一方面/, label: '「一方面/另一方面」模板转折' },
];

function scanCliches(lines, hits) {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const w of CLICHES) {
      if (line.includes(w)) {
        hits.push({ line: i + 1, type: 'cliches', severity: 'yellow', message: `AI 套话：${w}`, snippet: line.trim().slice(0, 120) });
      }
    }
    for (const p of CLICHE_PATTERNS) {
      if (p.re.test(line)) {
        hits.push({ line: i + 1, type: 'cliches', severity: 'yellow', message: p.label, snippet: line.trim().slice(0, 120) });
      }
    }
  }
}

function scanBold(lines, hits) {
  // 加粗密度：整体 ** 对数 / 非空行数。>15% 提示。
  const nonEmpty = lines.filter((l) => l.trim()).length || 1;
  let boldPairs = 0;
  const boldLines = [];
  for (let i = 0; i < lines.length; i++) {
    const n = (lines[i].match(/\*\*/g) || []).length;
    if (n > 0) {
      boldPairs += Math.floor(n / 2);
      boldLines.push(i + 1);
    }
  }
  const density = boldPairs / nonEmpty;
  if (density > 0.15) {
    hits.push({
      line: boldLines[0] || 1,
      type: 'structure',
      severity: 'yellow',
      message: `加粗密度偏高（${(density * 100).toFixed(0)}%，${boldPairs} 处加粗 / ${nonEmpty} 行），重点稀释`,
      snippet: `加粗行：${boldLines.slice(0, 8).join(', ')}${boldLines.length > 8 ? ' …' : ''}`,
    });
  }
  // 单段加粗过多
  for (let i = 0; i < lines.length; i++) {
    const n = (lines[i].match(/\*\*/g) || []).length / 2;
    if (n >= 3) {
      hits.push({ line: i + 1, type: 'structure', severity: 'yellow', message: `单行 ${n} 处加粗，像幻灯片不像散文`, snippet: lines[i].trim().slice(0, 120) });
    }
  }
}

function paragraphs(lines) {
  const paras = [];
  let cur = [];
  let startLine = 0;
  lines.forEach((l, idx) => {
    if (l.trim() === '') {
      if (cur.length) {
        paras.push({ start: startLine + 1, text: cur.join('\n') });
        cur = [];
      }
    } else {
      if (!cur.length) startLine = idx;
      cur.push(l);
    }
  });
  if (cur.length) paras.push({ start: startLine + 1, text: cur.join('\n') });
  return paras;
}

function scanUniform(lines, hits) {
  const paras = paragraphs(lines).filter((p) => p.text.length > 40 && !/^[#>\-\*\d]/.test(p.text.trim()));
  if (paras.length < 4) return;
  const lens = paras.map((p) => p.text.replace(/\s/g, '').length);
  const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
  const variance = lens.reduce((a, b) => a + (b - mean) ** 2, 0) / lens.length;
  const std = Math.sqrt(variance);
  const cv = mean ? std / mean : 0;
  if (cv < 0.15) {
    hits.push({
      line: paras[0].start,
      type: 'structure',
      severity: 'yellow',
      message: `段落长度过于均一（均值 ${mean.toFixed(0)} 字，变异系数 ${(cv * 100).toFixed(0)}%），阅读节奏像模板`,
      snippet: `段落长度：${lens.slice(0, 10).join(', ')}`,
    });
  }
}

function scanUnsourced(lines, hits) {
  const paras = paragraphs(lines);
  const dataRe = /(\d+(\.\d+)?\s*%)|(19|20)\d{2}\s*年|研究表明|数据显示|据统计|调查显示|报告指出|专家指出/;
  const hasSource = (t) => /https?:\/\/|\[[^\]]+\]\([^)]+\)|\[\[[^\]]+\]\]|来源[:：]|出处[:：]|参考[:：]/.test(t);
  for (const p of paras) {
    if (!dataRe.test(p.text)) continue;
    if (hasSource(p.text)) continue;
    const linesIn = p.text.split('\n');
    for (let j = 0; j < linesIn.length; j++) {
      if (dataRe.test(linesIn[j])) {
        hits.push({
          line: p.start + j,
          type: 'unsourced_data',
          severity: 'yellow',
          message: '数据/结论无来源：同段没有链接或出处',
          snippet: linesIn[j].trim().slice(0, 120),
        });
      }
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('用法: prose-lint.mjs --file <草稿路径>');
    out({ usage: 'prose-lint.mjs --file <draft>' });
    return 0;
  }
  if (!args.file) {
    say('缺少 --file。');
    out({ error: 'missing --file' });
    return 2;
  }
  let content;
  try {
    content = await fs.readFile(path.resolve(process.cwd(), args.file), 'utf8');
  } catch {
    say(`读不到文件：${args.file}`);
    out({ error: 'file not found', file: args.file });
    return 2;
  }
  const lines = content.split(/\r?\n/);
  const hits = [];
  scanCliches(lines, hits);
  scanBold(lines, hits);
  scanUniform(lines, hits);
  scanUnsourced(lines, hits);
  hits.sort((a, b) => a.line - b.line);

  const byType = hits.reduce((m, h) => ((m[h.type] = (m[h.type] || 0) + 1), m), {});
  say(`prose-lint：${hits.length} 处提示${hits.length ? '（' + Object.entries(byType).map(([k, v]) => `${k}:${v}`).join(', ') + '）' : ''}。`);
  out({ file: args.file, total: hits.length, by_type: byType, hits });
  return hits.length ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`prose-lint 自身错误：${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

#!/usr/bin/env node
// VibeAll blindrun · prose-lint.mjs
// Post-draft lint: line-level scan for AI clichés, structural anomalies
// (bold density / uniform paragraph lengths), and unsourced data. English lexicon by
// default; pass --lang zh for the Chinese lexicon. Zero dependencies, Node 20+.
//
// Usage: node .vibeall/core/scripts/prose-lint.mjs --file drafts/post.md [--lang en|zh]
// Exit codes: 0 clean / 1 issues found / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = { lang: 'en' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--file') out.file = argv[++i];
    else if (argv[i] === '--lang') out.lang = argv[++i];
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

// English AI clichés. Matched case-insensitively as substrings/phrases.
const EN_CLICHES = [
  'delve into', 'delving into', 'tapestry', "it's worth noting", "it is worth noting",
  "it's important to note", "in today's fast-paced world", 'in today\'s world', 'fast-paced world',
  'furthermore', 'moreover', 'unlock the', 'unlock your', 'leverage the', 'leverage your',
  'game-changer', 'game changer', 'dive deep', 'deep dive', 'in conclusion', 'at the end of the day',
  'a testament to', 'seamlessly', 'robust solution', 'cutting-edge', 'revolutionary', 'elevate your',
  'embark on', 'navigate the landscape', 'in the realm of', 'intricate', 'pivotal', 'underscores',
  'holistic', 'synergy', 'paradigm shift', 'foster innovation', 'empower', 'streamline',
  'take it to the next level', 'ever-evolving', 'in this article', 'let\'s dive', 'let us dive',
  'a double-edged sword', 'the bottom line', 'needless to say', 'in a nutshell',
  'first and foremost', 'on the other hand, it is', 'look no further', 'the key takeaway',
];

// Chinese AI clichés, available via --lang zh.
const ZH_CLICHES = [
  '总而言之', '综上所述', '总的来说', '值得注意的是', '值得一提的是', '不仅如此',
  '底层逻辑', '赋能', '一把双刃剑', '毋庸置疑', '不可否认', '众所周知', '显而易见',
  '至关重要', '不可或缺', '深入探讨', '助力', '护航', '闭环', '抓手', '降本增效',
  '全方位', '多维度', '打造', '重塑', '颠覆', '在当今', '时代背景下', '随着时代的发展',
  '随着科技的进步', '随着人工智能的发展', '让我们一起', '让我们', '充满无限可能',
  '开启新篇章', '翻开新的一页', '未来可期', '任重道远', '行稳致远',
];

const EN_PATTERNS = [
  { re: /in today'?s [^.\n]{0,25}(world|era|age)/i, label: 'vague opener "in today\'s ... world"' },
  { re: /it (is|'s) (worth|important) (noting|to note)/i, label: '"it is worth noting" filler' },
  { re: /not only[^.\n]{0,60}but also/i, label: 'template "not only ... but also"' },
  { re: /let'?s (dive|delve|explore|unpack)/i, label: '"let\'s dive/delve" opener' },
  { re: /in the (ever-)?evolving (landscape|world|realm)/i, label: '"ever-evolving landscape" filler' },
  { re: /(first(ly)?|first of all)[^.\n]{0,60}(second(ly)?|next)[^.\n]{0,60}(finally|lastly)/i, label: 'template enumeration first/second/finally' },
];

const ZH_PATTERNS = [
  { re: /在当今[^。\n]{0,20}时代/, label: '「在当今……时代」空泛开头' },
  { re: /随着[^。\n]{2,20}(的)?(发展|普及|到来|兴起)/, label: '「随着……发展」空泛开头' },
  { re: /首先[^。\n]{0,40}其次[^。\n]{0,40}(最后|再次)/, label: '「首先/其次/最后」模板枚举' },
  { re: /一方面[^。\n]{0,60}另一方面/, label: '「一方面/另一方面」模板转折' },
];

const LEXICONS = {
  en: { words: EN_CLICHES, patterns: EN_PATTERNS },
  zh: { words: ZH_CLICHES, patterns: ZH_PATTERNS },
};

function scanCliches(lines, hits, lang) {
  const lexicon = LEXICONS[lang] || LEXICONS.en;
  const lowerWords = lexicon.words.map((w) => w.toLowerCase());
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();
    for (const w of lowerWords) {
      if (lower.includes(w)) {
        hits.push({ line: i + 1, type: 'cliches', severity: 'yellow', message: `AI cliché: "${w}"`, snippet: line.trim().slice(0, 160) });
      }
    }
    for (const p of lexicon.patterns) {
      if (p.re.test(line)) {
        hits.push({ line: i + 1, type: 'cliches', severity: 'yellow', message: p.label, snippet: line.trim().slice(0, 160) });
      }
    }
  }
}

function scanBold(lines, hits) {
  // Bold density: ** pairs / non-empty lines. Flag above 15%.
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
      message: `bold density high (${(density * 100).toFixed(0)}%, ${boldPairs} bold runs / ${nonEmpty} lines); emphasis is diluted`,
      snippet: `bold lines: ${boldLines.slice(0, 8).join(', ')}${boldLines.length > 8 ? ' ...' : ''}`,
    });
  }
  for (let i = 0; i < lines.length; i++) {
    const n = (lines[i].match(/\*\*/g) || []).length / 2;
    if (n >= 3) {
      hits.push({ line: i + 1, type: 'structure', severity: 'yellow', message: `${n} bold runs on one line; reads like slides, not prose`, snippet: lines[i].trim().slice(0, 160) });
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
      message: `paragraph lengths too uniform (mean ${mean.toFixed(0)} chars, CV ${(cv * 100).toFixed(0)}%); rhythm reads like a template`,
      snippet: `paragraph lengths: ${lens.slice(0, 10).join(', ')}`,
    });
  }
}

function scanUnsourced(lines, hits) {
  const paras = paragraphs(lines);
  const dataRe =
    /(\d+(\.\d+)?\s*%)|(19|20)\d{2}\s*(年)?|research shows|studies show|according to|statistics show|data shows|survey shows|report indicates|experts say|研究表明|数据显示|据统计|调查显示|报告指出|专家指出/i;
  const hasSource = (t) => /https?:\/\/|\[[^\]]+\]\([^)]+\)|\[\[[^\]]+\]\]|来源[:：]|出处[:：]|参考[:：]|source:|sources:/i.test(t);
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
          message: 'data/claim has no source: no link or citation in the same paragraph',
          snippet: linesIn[j].trim().slice(0, 160),
        });
      }
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('Usage: prose-lint.mjs --file <draft> [--lang en|zh]');
    out({ usage: 'prose-lint.mjs --file <draft> [--lang en|zh]' });
    return 0;
  }
  if (!args.file) {
    say('Missing --file.');
    out({ error: 'missing --file' });
    return 2;
  }
  const lang = String(args.lang || 'en').toLowerCase();
  if (!LEXICONS[lang]) {
    say(`Unsupported --lang "${args.lang}"; falling back to en.`);
  }
  const useLang = LEXICONS[lang] ? lang : 'en';

  let content;
  try {
    content = await fs.readFile(path.resolve(process.cwd(), args.file), 'utf8');
  } catch {
    say(`Cannot read file: ${args.file}`);
    out({ error: 'file not found', file: args.file });
    return 2;
  }
  const lines = content.split(/\r?\n/);
  const hits = [];
  scanCliches(lines, hits, useLang);
  scanBold(lines, hits);
  scanUniform(lines, hits);
  scanUnsourced(lines, hits);
  hits.sort((a, b) => a.line - b.line);

  const byType = hits.reduce((m, h) => ((m[h.type] = (m[h.type] || 0) + 1), m), {});
  say(`prose-lint (lang=${useLang}): ${hits.length} hint(s)${hits.length ? ' (' + Object.entries(byType).map(([k, v]) => `${k}:${v}`).join(', ') + ')' : ''}.`);
  out({ file: args.file, lang: useLang, total: hits.length, by_type: byType, hits });
  return hits.length ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`prose-lint internal error: ${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

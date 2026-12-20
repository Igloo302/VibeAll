#!/usr/bin/env node
// VibeAll blindrun · vault-lint.mjs
// 落盘前校验：备份原文件、YAML Frontmatter 语法、[[wikilinks]] 全库验真、
// 孤岛检测与反向连接候选。保守解析，不删未知 YAML 字段。零依赖，Node 20+。
//
// 用法：node .vibeall/core/scripts/vault-lint.mjs --vault ~/Vault --file ~/Vault/note.md
// 退出码：0 通过 / 1 发现问题（坏 YAML 或臆造断链）/ 2 脚本自身错误

import { promises as fs } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--vault') out.vault = argv[++i];
    else if (argv[i] === '--file') out.file = argv[++i];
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
function expand(p) {
  return path.resolve(p.replace(/^~(?=$|[\\/])/, process.env.HOME || '~'));
}

const SKIP_DIRS = new Set(['.obsidian', '.trash', '.git', 'node_modules']);

async function walk(dir, acc) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (SKIP_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walk(full, acc);
    else if (e.isFile() && e.name.toLowerCase().endsWith('.md')) acc.push(full);
  }
}

function stripQuote(s) {
  return s.replace(/^['"]|['"]$/g, '');
}
function toArray(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim()) return v.split(/[,\s]+/).filter(Boolean);
  return [];
}

// 保守解析并收集语法问题。未知字段原样保留在 fields 里。
function parseFrontmatter(content) {
  const issues = [];
  const fm = {};
  const fields = [];
  if (!content.startsWith('---')) {
    return { hasFrontmatter: false, fm, fields, issues, bodyStart: 0, body: content };
  }
  const lines = content.split(/\r?\n/);
  let closeIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      closeIdx = i;
      break;
    }
  }
  if (closeIdx === -1) {
    issues.push({ line: 1, message: 'Frontmatter 缺少闭合的 --- 分隔线' });
    return { hasFrontmatter: true, fm, fields, issues, bodyStart: 0, body: content };
  }
  const seen = new Set();
  let curKey = null;
  for (let i = 1; i < closeIdx; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (/^\t/.test(line)) {
      issues.push({ line: i + 1, message: 'Frontmatter 缩进使用了 Tab，YAML 要求空格' });
      continue;
    }
    const listMatch = line.match(/^(\s*)-\s+(.*)$/);
    if (listMatch) {
      if (!curKey) {
        issues.push({ line: i + 1, message: '列表项没有归属的 key' });
      } else {
        if (!Array.isArray(fm[curKey])) fm[curKey] = [];
        fm[curKey].push(stripQuote(listMatch[2].trim()));
      }
      continue;
    }
    const m = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!m) {
      issues.push({ line: i + 1, message: `无法解析的 Frontmatter 行：${line.trim().slice(0, 60)}` });
      continue;
    }
    const key = m[1];
    if (seen.has(key)) issues.push({ line: i + 1, message: `重复的 Frontmatter 字段：${key}` });
    seen.add(key);
    fields.push(key);
    curKey = key;
    const val = m[2].trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      fm[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => stripQuote(s.trim()))
        .filter(Boolean);
    } else if ((val.startsWith('"') && !val.endsWith('"')) || (val.startsWith("'") && !val.endsWith("'"))) {
      issues.push({ line: i + 1, message: `字段 ${key} 的引号未闭合` });
      fm[key] = val;
    } else if (val === '') {
      fm[key] = [];
    } else {
      fm[key] = stripQuote(val);
    }
  }
  const bodyStart = closeIdx + 1;
  const body = lines.slice(bodyStart).join('\n');
  return { hasFrontmatter: true, fm, fields, issues, bodyStart, body };
}

function extractLinks(text) {
  const links = [];
  const re = /\[\[([^\]]+)\]\]/g;
  const lines = text.split(/\r?\n/);
  lines.forEach((line, idx) => {
    let m;
    while ((m = re.exec(line))) {
      const raw = m[1];
      const target = raw.split('|')[0].split('#')[0].trim();
      links.push({ target, raw, line: idx + 1 });
    }
  });
  return links;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('用法: vault-lint.mjs --vault <路径> --file <笔记>');
    out({ usage: 'vault-lint.mjs --vault <path> --file <note>' });
    return 0;
  }
  if (!args.vault || !args.file) {
    say('缺少 --vault 或 --file。');
    out({ error: 'missing --vault/--file' });
    return 2;
  }
  const vaultAbs = expand(args.vault);
  const fileAbs = expand(args.file);

  // 1. 写前备份
  let backup = null;
  try {
    const content0 = await fs.readFile(fileAbs, 'utf8');
    const seq = String(Date.now());
    const dest = path.join(ROOT, '.vibeall', 'snapshots', `vault-${seq}`, path.basename(fileAbs));
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, content0, 'utf8');
    backup = path.relative(ROOT, dest);
    say(`已备份原文件 → ${backup}`);
  } catch {
    say('原文件不存在（新建笔记），跳过备份。');
  }

  // 2. 读取全文
  let content;
  try {
    content = await fs.readFile(fileAbs, 'utf8');
  } catch {
    say(`读不到笔记：${fileAbs}`);
    out({ error: 'file not found', file: args.file });
    return 2;
  }

  const parsed = parseFrontmatter(content);
  const links = extractLinks(parsed.body);

  // 3. 建立全库索引（名称 + 别名）
  const files = [];
  await walk(vaultAbs, files);
  const nameMap = new Map(); // lower -> canonical name
  const notes = {};
  for (const f of files) {
    let c;
    try {
      c = await fs.readFile(f, 'utf8');
    } catch {
      continue;
    }
    const p = parseFrontmatter(c);
    const name = path.basename(f, '.md');
    const aliases = toArray(p.fm.aliases || p.fm.alias || p.fm['别名']);
    const tags = toArray(p.fm.tags || p.fm.tag);
    const bodyLinks = extractLinks(p.body);
    notes[name] = { path: path.relative(vaultAbs, f), aliases, tags, body: p.body, outLinks: bodyLinks };
    nameMap.set(name.toLowerCase(), name);
    for (const a of aliases) nameMap.set(String(a).toLowerCase(), name);
  }

  // 4. 验链：臆造/断链
  const genuine = new Set(notes[path.basename(fileAbs, '.md')] ? [path.basename(fileAbs, '.md').toLowerCase()] : []);
  const broken = [];
  const verified = [];
  for (const l of links) {
    const key = l.target.toLowerCase();
    if (!key) continue;
    if (nameMap.has(key) || genuine.has(key)) {
      verified.push({ line: l.line, target: nameMap.get(key) || l.target });
    } else {
      broken.push({ line: l.line, target: l.target, message: `臆造/断链：全库找不到「${l.target}」` });
    }
  }

  // 5. 孤岛检测（全库度=0）
  const incoming = {};
  for (const name of Object.keys(notes)) incoming[name] = 0;
  for (const [name, n] of Object.entries(notes)) {
    for (const l of n.outLinks) {
      const t = nameMap.get(l.target.toLowerCase());
      if (t && t !== name) incoming[t] = (incoming[t] || 0) + 1;
    }
  }
  const orphans = Object.entries(notes)
    .filter(([name, n]) => {
      const out = n.outLinks.filter((l) => nameMap.has(l.target.toLowerCase())).length;
      return out === 0 && (incoming[name] || 0) === 0;
    })
    .map(([name]) => name);

  // 6. 反向连接候选：共享 tag / 标题词，且当前笔记未链过去
  const curName = path.basename(fileAbs, '.md');
  const curTags = new Set(toArray(parsed.fm.tags || parsed.fm.tag).map((t) => t.toLowerCase()));
  const linkedTargets = new Set(links.map((l) => l.target.toLowerCase()));
  const candidates = [];
  for (const [name, n] of Object.entries(notes)) {
    if (name === curName) continue;
    if (linkedTargets.has(name.toLowerCase())) continue;
    let score = 0;
    const why = [];
    for (const t of n.tags) {
      if (curTags.has(String(t).toLowerCase())) {
        score += 3;
        why.push(`同标签 #${t}`);
      }
    }
    const titleWords = name.split(/[\s\-_]+/).filter((w) => w.length > 1);
    for (const w of titleWords) {
      if (parsed.body.includes(w) || curName.includes(w)) {
        score += 2;
        why.push(`同词「${w}」`);
      }
    }
    if (score > 0) candidates.push({ name, link: `[[${name}]]`, score, why });
  }
  candidates.sort((a, b) => b.score - a.score);

  const badYaml = parsed.issues.length > 0;
  const brokenLinks = broken.length > 0;
  say(
    `vault-lint：YAML ${badYaml ? `问题 ${parsed.issues.length} 处` : 'OK'}；` +
      `双链 ${verified.length} 真 / ${broken.length} 断；孤岛 ${orphans.length} 篇。`
  );
  out({
    file: args.file,
    backup,
    frontmatter: {
      present: parsed.hasFrontmatter,
      fields: parsed.fields,
      issues: parsed.issues,
      unknown_fields_preserved: parsed.fields,
    },
    links: { verified, broken },
    orphans,
    reverse_link_candidates: candidates.slice(0, 3),
  });
  return badYaml || brokenLinks ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`vault-lint 自身错误：${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

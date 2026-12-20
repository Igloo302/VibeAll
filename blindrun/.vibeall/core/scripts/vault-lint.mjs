#!/usr/bin/env node
// VibeAll blindrun · vault-lint.mjs
// Pre-save validation: back up the original file, validate YAML frontmatter syntax,
// verify [[wikilinks]] against the whole vault, and report orphans plus reverse-link
// candidates. Conservative parsing; unknown YAML fields are preserved. Zero dependencies,
// Node 20+.
//
// Usage: node .vibeall/core/scripts/vault-lint.mjs --vault ~/Vault --file ~/Vault/note.md
// Exit codes: 0 pass / 1 problem found (bad YAML or fabricated links) / 2 script error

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

// Conservative parse that also collects syntax issues. Unknown fields are left intact.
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
    issues.push({ line: 1, message: 'frontmatter is missing the closing --- delimiter' });
    return { hasFrontmatter: true, fm, fields, issues, bodyStart: 0, body: content };
  }
  const seen = new Set();
  let curKey = null;
  for (let i = 1; i < closeIdx; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (/^\t/.test(line)) {
      issues.push({ line: i + 1, message: 'frontmatter indented with a Tab; YAML requires spaces' });
      continue;
    }
    const listMatch = line.match(/^(\s*)-\s+(.*)$/);
    if (listMatch) {
      if (!curKey) {
        issues.push({ line: i + 1, message: 'list item has no owning key' });
      } else {
        if (!Array.isArray(fm[curKey])) fm[curKey] = [];
        fm[curKey].push(stripQuote(listMatch[2].trim()));
      }
      continue;
    }
    const m = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!m) {
      issues.push({ line: i + 1, message: `unparseable frontmatter line: ${line.trim().slice(0, 60)}` });
      continue;
    }
    const key = m[1];
    if (seen.has(key)) issues.push({ line: i + 1, message: `duplicate frontmatter field: ${key}` });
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
      issues.push({ line: i + 1, message: `unclosed quote in field ${key}` });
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
    say('Usage: vault-lint.mjs --vault <path> --file <note>');
    out({ usage: 'vault-lint.mjs --vault <path> --file <note>' });
    return 0;
  }
  if (!args.vault || !args.file) {
    say('Missing --vault or --file.');
    out({ error: 'missing --vault/--file' });
    return 2;
  }
  const vaultAbs = expand(args.vault);
  const fileAbs = expand(args.file);

  // 1. Pre-save backup
  let backup = null;
  try {
    const content0 = await fs.readFile(fileAbs, 'utf8');
    const seq = String(Date.now());
    const dest = path.join(ROOT, '.vibeall', 'snapshots', `vault-${seq}`, path.basename(fileAbs));
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, content0, 'utf8');
    backup = path.relative(ROOT, dest);
    say(`Backed up original file -> ${backup}`);
  } catch {
    say('Original file does not exist (new note); skipping backup.');
  }

  // 2. Read full content
  let content;
  try {
    content = await fs.readFile(fileAbs, 'utf8');
  } catch {
    say(`Cannot read note: ${fileAbs}`);
    out({ error: 'file not found', file: args.file });
    return 2;
  }

  const parsed = parseFrontmatter(content);
  const links = extractLinks(parsed.body);

  // 3. Build a vault index (names + aliases)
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

  // 4. Verify links: fabricated / broken
  const curName = path.basename(fileAbs, '.md');
  const genuine = new Set(notes[curName] ? [curName.toLowerCase()] : []);
  const broken = [];
  const verified = [];
  for (const l of links) {
    const key = l.target.toLowerCase();
    if (!key) continue;
    if (nameMap.has(key) || genuine.has(key)) {
      verified.push({ line: l.line, target: nameMap.get(key) || l.target });
    } else {
      broken.push({ line: l.line, target: l.target, message: `fabricated/broken link: "${l.target}" is not in the vault` });
    }
  }

  // 5. Orphan detection (vault-wide degree = 0)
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

  // 6. Reverse-link candidates: shared tags / title words, not yet linked from this note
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
        why.push(`shared tag #${t}`);
      }
    }
    const titleWords = name.split(/[\s\-_]+/).filter((w) => w.length > 1);
    for (const w of titleWords) {
      if (parsed.body.includes(w) || curName.includes(w)) {
        score += 2;
        why.push(`shared word "${w}"`);
      }
    }
    if (score > 0) candidates.push({ name, link: `[[${name}]]`, score, why });
  }
  candidates.sort((a, b) => b.score - a.score);

  const badYaml = parsed.issues.length > 0;
  const brokenLinks = broken.length > 0;
  say(
    `vault-lint: YAML ${badYaml ? `${parsed.issues.length} issue(s)` : 'OK'}; ` +
      `links ${verified.length} valid / ${broken.length} broken; orphans ${orphans.length}.`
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
    say(`vault-lint internal error: ${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

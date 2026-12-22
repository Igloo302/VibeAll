#!/usr/bin/env node
// VibeAll blindrun · vault-index.mjs
// Pre-writing retrieval: scan an Obsidian vault's .md files, extract filename/aliases/
// tags/frontmatter fields, rank the Top 5 notes for a topic, and return exact
// [[wikilink names]]. Zero dependencies, Node 20+.
//
// Usage: node .vibeall/core/scripts/vault-index.mjs --vault ~/Vault --topic "payment retry"
// Exit codes: 0 done (including cold_start) / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--vault') out.vault = argv[++i];
    else if (argv[i] === '--topic') out.topic = argv[++i];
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

const SKIP_DIRS = new Set(['.obsidian', '.trash', '.git', 'node_modules', '.DS_Store']);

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

// Conservative frontmatter parse: only the first --- ... --- block; key: value and
// simple list items. Unknown fields are kept as-is.
function parseFrontmatter(content) {
  const fm = {};
  let body = content;
  if (content.startsWith('---')) {
    const end = content.indexOf('\n---', 3);
    if (end !== -1) {
      const block = content.slice(3, end).trim();
      body = content.slice(end + 4);
      let curKey = null;
      for (const raw of block.split(/\r?\n/)) {
        if (!raw.trim()) continue;
        const listMatch = raw.match(/^\s*-\s+(.*)$/);
        if (listMatch && curKey) {
          if (!Array.isArray(fm[curKey])) fm[curKey] = [];
          fm[curKey].push(stripQuote(listMatch[1].trim()));
          continue;
        }
        const m = raw.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
        if (m) {
          curKey = m[1];
          const val = m[2].trim();
          if (val.startsWith('[') && val.endsWith(']')) {
            fm[curKey] = val
              .slice(1, -1)
              .split(',')
              .map((s) => stripQuote(s.trim()))
              .filter(Boolean);
          } else if (val === '') {
            fm[curKey] = [];
          } else {
            fm[curKey] = stripQuote(val);
          }
        }
      }
    }
  }
  return { fm, body };
}
function stripQuote(s) {
  return s.replace(/^['"]|['"]$/g, '');
}
function toArray(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim()) return v.split(/[,\s]+/).filter(Boolean);
  return [];
}

function tokenize(topic) {
  return (topic || '')
    .toLowerCase()
    .split(/[\s,，、;；\/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function scoreNote(note, tokens) {
  const title = note.name.toLowerCase();
  const aliases = note.aliases.map((a) => a.toLowerCase());
  const tags = note.tags.map((t) => t.toLowerCase());
  const body = note.body.toLowerCase();
  let score = 0;
  const hits = [];
  for (const t of tokens) {
    if (title.includes(t)) {
      score += 6;
      hits.push(`title:${t}`);
    }
    if (aliases.some((a) => a.includes(t))) {
      score += 4;
      hits.push(`alias:${t}`);
    }
    if (tags.some((x) => x.includes(t))) {
      score += 3;
      hits.push(`tag:${t}`);
    }
    const occurrences = body.split(t).length - 1;
    if (occurrences > 0) {
      score += Math.min(occurrences, 5);
      hits.push(`body x${occurrences}`);
    }
  }
  return { score, hits };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('Usage: vault-index.mjs --vault <path> --topic <keyword>');
    out({ usage: 'vault-index.mjs --vault <path> --topic <keyword>' });
    return 0;
  }
  if (!args.vault || !args.topic) {
    say('Missing --vault or --topic.');
    out({ error: 'missing --vault/--topic' });
    return 2;
  }
  const vaultAbs = path.resolve(args.vault.replace(/^~(?=$|[\\/])/, process.env.HOME || '~'));
  let stat;
  try {
    stat = await fs.stat(vaultAbs);
  } catch {
    say(`Vault does not exist: ${vaultAbs}`);
    out({ error: 'vault not found', vault: args.vault });
    return 2;
  }
  if (!stat.isDirectory()) {
    say(`Vault is not a directory: ${vaultAbs}`);
    out({ error: 'vault not a directory' });
    return 2;
  }

  const files = [];
  await walk(vaultAbs, files);

  const notes = [];
  for (const f of files) {
    let content;
    try {
      content = await fs.readFile(f, 'utf8');
    } catch {
      continue;
    }
    const { fm, body } = parseFrontmatter(content);
    const name = path.basename(f, '.md');
    const aliases = toArray(fm.aliases || fm.alias || fm['别名']);
    const tags = toArray(fm.tags || fm.tag);
    notes.push({
      name,
      path: path.relative(vaultAbs, f),
      aliases,
      tags,
      fields: Object.keys(fm),
      body,
    });
  }

  const tokens = tokenize(args.topic);
  const ranked = notes
    .map((n) => {
      const { score, hits } = scoreNote(n, tokens);
      return { n, score, hits };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((r) => ({
      name: r.n.name,
      link: `[[${r.n.name}]]`,
      path: r.n.path,
      score: r.score,
      hits: r.hits,
      aliases: r.n.aliases,
      tags: r.n.tags,
      fields: r.n.fields,
    }));

  const coldStart = notes.length < 3;
  say(
    `Vault has ${notes.length} note(s); topic "${args.topic}" matched ${ranked.length}.` +
      (coldStart ? ' Fewer than 3 notes, cold_start=true: gather material before citing.' : '')
  );
  out({
    vault: vaultAbs,
    topic: args.topic,
    total_notes: notes.length,
    cold_start: coldStart,
    top_notes: ranked,
    all_note_names: notes.map((n) => n.name),
  });
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`vault-index internal error: ${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

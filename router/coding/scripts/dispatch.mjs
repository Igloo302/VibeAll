#!/usr/bin/env node
// VibeAll PA · dispatch.mjs
// Validate a four-section job brief and persist it to .vibeall/dispatch/<job-id>/.
// Zero dependencies, Node 20+.
//
// Usage:
//   node router/coding/scripts/dispatch.mjs --input brief.json [--root <dir>] [--job-id <id>] [--files a,b]
//   node router/coding/scripts/dispatch.mjs --goal "..." --boundary "..." --return-format "..." \
//     --done-when "..." [--done-when "..."] [--job-id <id>] [--files a,b] [--root <dir>]
//
// Output (stdout JSON): validation result, job_id, paths, baseline snapshot, exit 0/1/2.
// Exit codes: 0 dispatched / 1 rejected (missing or non-checkable brief) / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);

const HELP = `Usage:
  node router/coding/scripts/dispatch.mjs --input <brief.json> [--root <dir>] [--job-id <id>] [--files a,b]
  node router/coding/scripts/dispatch.mjs --goal "..." --boundary "..." --return-format "..." --done-when "..." [--root <dir>]

Required brief fields:
  goal           Non-empty string
  boundary       Non-empty string
  return_format  Non-empty string
  done_when      Non-empty array; at least one item must be mechanically checkable

Exit codes: 0 pass / 1 rejected / 2 script error`;

function parseArgs(argv) {
  const opts = { doneWhen: [], files: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--input') opts.input = requireVal(argv, ++i, a);
    else if (a === '--stdin') opts.stdin = true;
    else if (a === '--root') opts.root = requireVal(argv, ++i, a);
    else if (a === '--job-id') opts.jobId = requireVal(argv, ++i, a);
    else if (a === '--goal') opts.goal = requireVal(argv, ++i, a);
    else if (a === '--boundary') opts.boundary = requireVal(argv, ++i, a);
    else if (a === '--return-format') opts.returnFormat = requireVal(argv, ++i, a);
    else if (a === '--done-when') opts.doneWhen.push(requireVal(argv, ++i, a));
    else if (a === '--files') {
      const csv = requireVal(argv, ++i, a);
      opts.files.push(...csv.split(',').map((s) => s.trim()).filter(Boolean));
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  return opts;
}

function requireVal(argv, idx, flag) {
  if (idx >= argv.length || argv[idx] === undefined) {
    throw new Error(`Missing value for ${flag}`);
  }
  return argv[idx];
}

function out(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

function say(msg) {
  process.stderr.write(msg + '\n', 'utf8');
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

function nonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function sanitizeSlug(text) {
  const slug = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return slug || 'job';
}

function makeJobId(goal) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '').replace('T', '-');
  return `${stamp}-${sanitizeSlug(goal)}`;
}

const VALID_JOB_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

// Mechanical check heuristic for string-only done_when items.
const MECHANICAL_PATTERNS = [
  /`[^`]+`/,
  /\b(node|npm|pnpm|yarn|bun|pytest|python3?|cargo|go\s+test|curl|grep|rg|jq|sha256sum|shasum|git\s+diff|tsc|eslint|vitest|jest|gradle|mvn|swift\s+test|make)\b/i,
  /\btest\s+-[efdsrwx]\b/,
  /\bexit(?:s|ed)?(?:\s+with)?(?:\s+code)?\s+\d+\b/i,
  /\bhttp\s+[1-5]\d\d\b/i,
  /\bstatus(?:\s+code)?\s*(?:=|==|:|is)?\s*[1-5]\d\d\b/i,
  /\b(sha-?256|checksum)\b/i,
  /(<=|>=|==|!=)\s*\d+/,
  /\b(file|path|artifact)\b.*\b(exists?|created|written|present)\b/i,
  /\b(contains?|matches?)\s+["'`]/i,
  /\bjson\b.*\b(key|field|schema|valid|parses?)\b/i,
];

function isMechanicallyCheckable(rawText, explicitCheck, explicitFlag) {
  if (explicitFlag === true) return true;
  if (nonEmptyString(explicitCheck)) return true;
  return MECHANICAL_PATTERNS.some((re) => re.test(rawText));
}

function normalizeDoneWhen(raw) {
  if (!Array.isArray(raw)) return { items: [], error: 'done_when must be a non-empty array' };
  const items = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    const fallbackId = `DW-${i + 1}`;
    if (typeof entry === 'string') {
      const text = entry.trim();
      if (!text) return { items: [], error: `done_when[${i}] is empty` };
      items.push({
        id: fallbackId,
        text,
        check: null,
        mechanical: isMechanicallyCheckable(text, null, false),
      });
    } else if (entry && typeof entry === 'object') {
      const text = (entry.text ?? entry.criterion ?? entry.description ?? '').toString().trim();
      const check = (entry.check ?? entry.command ?? entry.verify ?? '').toString().trim() || null;
      const id = nonEmptyString(entry.id) ? entry.id.trim() : fallbackId;
      if (!text && !check) return { items: [], error: `done_when[${i}] has no text or check` };
      const finalText = text || check;
      items.push({
        id,
        text: finalText,
        check,
        mechanical: isMechanicallyCheckable(finalText, check, entry.mechanical),
      });
    } else {
      return { items: [], error: `done_when[${i}] must be a string or object` };
    }
  }
  return { items, error: null };
}

async function gitInfo(root) {
  try {
    const { stdout: inside } = await execFileP('git', ['rev-parse', '--is-inside-work-tree'], { cwd: root });
    if (inside.trim() !== 'true') return null;
    const { stdout: head } = await execFileP('git', ['rev-parse', 'HEAD'], { cwd: root });
    let branch = null;
    try {
      const { stdout: b } = await execFileP('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: root });
      branch = b.trim() || null;
    } catch {
      branch = null;
    }
    let dirty = false;
    try {
      const { stdout: st } = await execFileP('git', ['status', '--porcelain'], { cwd: root });
      dirty = st.trim().length > 0;
    } catch {
      dirty = false;
    }
    return { type: 'git', head: head.trim(), branch, dirty };
  } catch {
    return null;
  }
}

async function mtimeBaseline(root, fileList) {
  const files = [];
  for (const rel of fileList) {
    const abs = path.resolve(root, rel);
    try {
      const st = await fs.stat(abs);
      files.push({
        path: rel,
        exists: true,
        mtime_ms: Math.round(st.mtimeMs),
        mtime_iso: st.mtime.toISOString(),
      });
    } catch {
      files.push({ path: rel, exists: false, mtime_ms: null, mtime_iso: null });
    }
  }
  return { type: 'mtime', files };
}

function renderBriefMarkdown(jobId, goal, boundary, returnFormat, doneWhen) {
  const lines = [
    `# Job: ${jobId}`,
    '',
    '## Goal',
    '',
    goal,
    '',
    '## Boundary',
    '',
    boundary,
    '',
    '## Return Format',
    '',
    returnFormat,
    '',
    '## Done When',
    '',
  ];
  for (const item of doneWhen) {
    const tag = item.mechanical ? '[mechanical]' : '[manual]';
    lines.push(`- ${item.id} ${tag} ${item.text}`);
    if (item.check) lines.push(`  - Check: \`${item.check}\``);
  }
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    say(HELP);
    return 0;
  }

  const root = path.resolve(opts.root || process.cwd());
  let raw = {};
  if (opts.input) {
    const text = await fs.readFile(path.resolve(opts.input), 'utf8');
    raw = JSON.parse(text);
  } else if (opts.stdin) {
    const text = await readStdin();
    raw = JSON.parse(text);
  }

  const goal = nonEmptyString(opts.goal) ? opts.goal.trim() : (typeof raw.goal === 'string' ? raw.goal.trim() : '');
  const boundary = nonEmptyString(opts.boundary)
    ? opts.boundary.trim()
    : (typeof raw.boundary === 'string' ? raw.boundary.trim() : '');
  const returnFormat = nonEmptyString(opts.returnFormat)
    ? opts.returnFormat.trim()
    : (typeof raw.return_format === 'string' ? raw.return_format.trim() : '');
  const doneWhenSource = opts.doneWhen.length ? opts.doneWhen : raw.done_when;
  const baselineFiles = opts.files.length
    ? opts.files
    : (Array.isArray(raw.files) ? raw.files.filter(nonEmptyString).map((s) => s.trim()) : []);

  const errors = [];
  if (!goal) errors.push('missing required field: goal');
  if (!boundary) errors.push('missing required field: boundary');
  if (!returnFormat) errors.push('missing required field: return_format');

  const normalized = normalizeDoneWhen(doneWhenSource);
  if (doneWhenSource === undefined) {
    errors.push('missing required field: done_when');
  } else if (normalized.error) {
    errors.push(normalized.error);
  } else if (!normalized.items.length) {
    errors.push('done_when must contain at least one item');
  } else if (!normalized.items.some((i) => i.mechanical)) {
    errors.push('done_when must include at least one mechanically checkable item');
  }

  const jobId = nonEmptyString(opts.jobId)
    ? opts.jobId.trim()
    : (nonEmptyString(raw.job_id) ? raw.job_id.trim() : makeJobId(goal));

  if (!VALID_JOB_ID.test(jobId) || jobId.includes('..')) {
    errors.push(`invalid job_id: ${jobId}`);
  }

  if (errors.length) {
    say(`Rejected brief: ${errors.join('; ')}`);
    out({ ok: false, job_id: jobId, errors });
    return 1;
  }

  const baseline = (await gitInfo(root)) || (await mtimeBaseline(root, baselineFiles));
  const createdAt = new Date().toISOString();
  const relDir = path.join('.vibeall', 'dispatch', jobId);
  const absDir = path.join(root, relDir);
  await fs.mkdir(absDir, { recursive: true });

  const briefRel = path.join(relDir, 'brief.md').replaceAll(path.sep, '/');
  const statusRel = path.join(relDir, 'status.json').replaceAll(path.sep, '/');
  const briefMd = renderBriefMarkdown(jobId, goal, boundary, returnFormat, normalized.items);

  const statusObj = {
    job_id: jobId,
    status: 'dispatched',
    created_at: createdAt,
    brief_path: briefRel,
    baseline,
    done_when: normalized.items,
    done_when_count: normalized.items.length,
    mechanical_count: normalized.items.filter((i) => i.mechanical).length,
  };

  await fs.writeFile(path.join(absDir, 'brief.md'), briefMd, 'utf8');
  await fs.writeFile(path.join(absDir, 'status.json'), JSON.stringify(statusObj, null, 2) + '\n', 'utf8');

  say(`Dispatched job ${jobId} (${statusObj.mechanical_count}/${statusObj.done_when_count} mechanical) -> ${briefRel}`);
  out({
    ok: true,
    job_id: jobId,
    brief_path: briefRel,
    status_path: statusRel,
    created_at: createdAt,
    baseline,
    done_when_count: statusObj.done_when_count,
    mechanical_count: statusObj.mechanical_count,
  });
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    say(`dispatch error: ${err && err.message ? err.message : err}`);
    out({ ok: false, error: String(err && err.message ? err.message : err) });
    process.exit(2);
  });

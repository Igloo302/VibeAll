#!/usr/bin/env node
// VibeAll blindrun · verify.mjs
// Pre-delivery verification: run typecheck/build when defined in package.json, scan for
// exposed secrets, apply anti-fake heuristics, and detect dead local imports and
// process.env references. Zero dependencies, Node 20+.
//
// Usage:
//   node .vibeall/core/scripts/verify.mjs --files src/a.js,src/b.tsx
//   node .vibeall/core/scripts/verify.mjs            # defaults to files in git diff
//
// Exit codes: 0 pass / 1 problem found (red non-empty) / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const ROOT = process.cwd();
const SCRIPT_TIMEOUT = 60_000;

const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.vue', '.svelte']);

const ENV_WHITELIST = new Set([
  'NODE_ENV', 'PATH', 'HOME', 'PWD', 'SHELL', 'USER', 'CI', 'PORT', 'TZ',
  'LANG', 'LC_ALL', 'TMPDIR', 'TERM', 'npm_package_version',
]);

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

async function gitDiffFiles() {
  try {
    const { stdout } = await execFileP('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT });
    let files = stdout.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!files.length) {
      const st = await execFileP('git', ['status', '--porcelain'], { cwd: ROOT });
      files = st.stdout
        .split('\n')
        .map((l) => l.slice(3).trim())
        .filter(Boolean);
    }
    return files;
  } catch {
    return [];
  }
}

async function findPackageJson() {
  let dir = ROOT;
  for (let i = 0; i < 6; i++) {
    const p = path.join(dir, 'package.json');
    try {
      const raw = await fs.readFile(p, 'utf8');
      return { path: p, json: JSON.parse(raw) };
    } catch {
      /* keep walking up */
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function runScript(cwd, name) {
  return new Promise((resolve) => {
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const child = execFile(
      npm,
      ['run', name],
      { cwd, timeout: SCRIPT_TIMEOUT, maxBuffer: 8 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          const msg = (stderr || stdout || err.message || '').toString().trim();
          resolve({ ok: false, message: `npm run ${name} failed: ${msg.split('\n').slice(-6).join(' | ')}` });
        } else {
          resolve({ ok: true, message: `npm run ${name} passed` });
        }
      }
    );
    child.on('error', (e) => resolve({ ok: false, message: `npm run ${name} could not start: ${e.message}` }));
  });
}

const SECRET_RULES = [
  { re: /\bsk-[A-Za-z0-9]{16,}\b/, message: 'possible OpenAI-compatible API key (plaintext sk- prefix)' },
  { re: /\bAKIA[0-9A-Z]{16}\b/, message: 'possible AWS Access Key ID in plaintext' },
  { re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/, message: 'possible GitHub token in plaintext' },
  { re: /\b(xox[baprs]-[A-Za-z0-9-]{10,})\b/, message: 'possible Slack token in plaintext' },
  { re: /\bAIza[0-9A-Za-z_-]{30,}\b/, message: 'possible Google API key in plaintext' },
  {
    re: /(token|secret|api[_-]?key|password|passwd|private[_-]?key)\s*[:=]\s*['"][^'"\n]{8,}['"]/i,
    message: 'possible hardcoded token/secret/password assignment',
  },
];

const FAKE_RULES = [
  {
    re: /catch\s*\([^)]*\)\s*\{\s*\/\/\s*(ignore|swallow|todo|pass)/i,
    message: 'error commented out inside catch (silently swallowed)',
    level: 'red',
  },
  {
    re: /(simulate|fake|mock|placeholder)\s*(load|loading|delay|async|request|fetch|api)/i,
    message: 'possible fake async / fake request comment or name',
    level: 'red',
  },
  { re: /\b(TODO|FIXME|XXX|HACK)\b/, message: 'TODO/FIXME left behind', level: 'yellow' },
  { re: /\b(mock|placeholder|dummy|lorem ipsum)\b/i, message: 'mock/placeholder left behind; confirm it should ship', level: 'yellow' },
  {
    re: /localStorage\.(setItem|getItem)\s*\(/,
    message: 'business data in localStorage: check it is not faking backend persistence (yellow, needs context)',
    level: 'yellow',
  },
  {
    re: /setTimeout\s*\([^)]*,\s*(\d{3,})\s*\)/,
    message: 'long setTimeout: check it is not simulating a loading/fake async delay',
    level: 'yellow',
  },
];

function lineOfIndex(content, index) {
  let n = 1;
  for (let i = 0; i < index && i < content.length; i++) if (content[i] === '\n') n++;
  return n;
}

function scanLines(rel, content) {
  const red = [];
  const yellow = [];
  const lines = content.split(/\r?\n/);

  // Empty catch may span lines (catch (e) {\n}), so scan the whole content separately.
  const emptyCatch = /catch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\/[^\n]*)?\s*\}/g;
  let cm;
  while ((cm = emptyCatch.exec(content))) {
    red.push({ file: rel, line: lineOfIndex(content, cm.index), message: 'empty catch: swallows the error' });
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ln = i + 1;
    for (const r of SECRET_RULES) {
      if (r.re.test(line) && !/process\.env|import\.meta\.env/.test(line)) {
        red.push({ file: rel, line: ln, message: r.message });
      }
    }
    for (const r of FAKE_RULES) {
      if (r.re.test(line)) {
        const item = { file: rel, line: ln, message: r.message };
        if (r.level === 'red') red.push(item);
        else yellow.push(item);
      }
    }
  }
  return { red, yellow };
}

function resolveImport(fromAbs, spec) {
  const base = spec.startsWith('/') ? path.join(ROOT, spec) : path.resolve(path.dirname(fromAbs), spec);
  const candidates = [base];
  const ext = path.extname(base);
  if (!ext) {
    for (const e of ['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.json', '.vue', '.svelte']) {
      candidates.push(base + e);
    }
    for (const idx of ['index.js', 'index.ts', 'index.tsx', 'index.mjs']) {
      candidates.push(path.join(base, idx));
    }
  }
  return candidates;
}

async function existsAny(candidates) {
  for (const c of candidates) {
    try {
      const s = await fs.stat(c);
      if (s.isFile()) return true;
    } catch {
      /* try next */
    }
  }
  return false;
}

async function loadEnvKeys() {
  const keys = new Set();
  const names = ['.env', '.env.example', '.env.local', '.env.sample', '.env.development', '.env.production'];
  for (const n of names) {
    try {
      const raw = await fs.readFile(path.join(ROOT, n), 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
        if (m) keys.add(m[1]);
      }
    } catch {
      /* missing is fine */
    }
  }
  return keys;
}

async function scanImportsAndEnv(fileAbs, rel, content, envKeys) {
  const red = [];
  const yellow = [];
  const lines = content.split(/\r?\n/);
  const importRe = /(?:import\s[^'"]*?from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g;
  const envRe = /process\.env\.([A-Za-z_][A-Za-z0-9_]*)/g;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m;
    importRe.lastIndex = 0;
    while ((m = importRe.exec(line))) {
      const spec = m[1];
      if (!(spec.startsWith('.') || spec.startsWith('/'))) continue; // only local paths
      const ok = await existsAny(resolveImport(fileAbs, spec));
      if (!ok) red.push({ file: rel, line: i + 1, message: `dead local import: ${spec} resolves to no file` });
    }
    envRe.lastIndex = 0;
    while ((m = envRe.exec(line))) {
      const key = m[1];
      if (ENV_WHITELIST.has(key)) continue;
      if (envKeys.size && envKeys.has(key)) continue;
      yellow.push({
        file: rel,
        line: i + 1,
        message: `process.env.${key} is not defined in .env/.env.example; confirm it is provided at runtime`,
      });
    }
  }
  return { red, yellow };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('Usage: verify.mjs [--files a.js,b.tsx]');
    out({ usage: 'verify.mjs [--files <csv>]' });
    return 0;
  }

  const red = [];
  const yellow = [];
  const green = [];

  // 1. package.json scripts
  const pkg = await findPackageJson();
  if (pkg) {
    const scripts = (pkg.json && pkg.json.scripts) || {};
    const cwd = path.dirname(pkg.path);
    for (const name of ['typecheck', 'build']) {
      if (!scripts[name]) continue;
      const r = await runScript(cwd, name);
      (r.ok ? green : red).push({ file: path.relative(ROOT, pkg.path) || 'package.json', line: 1, message: r.message });
      say(`[${r.ok ? 'PASS' : 'FAIL'}] ${r.message}`);
    }
    if (!scripts.typecheck && !scripts.build) {
      say('package.json defines no typecheck/build script; skipping compile check.');
    }
  } else {
    say('No package.json found; skipping typecheck/build.');
  }

  // 2. Files to inspect
  let files = (args.files || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!files.length) files = await gitDiffFiles();
  files = files.filter((f) => CODE_EXT.has(path.extname(f).toLowerCase()));

  const envKeys = await loadEnvKeys();
  for (const rel of files) {
    let content;
    try {
      content = await fs.readFile(path.resolve(ROOT, rel), 'utf8');
    } catch {
      yellow.push({ file: rel, line: 1, message: 'could not read file (possibly deleted)' });
      continue;
    }
    const a = scanLines(rel, content);
    red.push(...a.red);
    yellow.push(...a.yellow);
    const b = await scanImportsAndEnv(path.resolve(ROOT, rel), rel, content, envKeys);
    red.push(...b.red);
    yellow.push(...b.yellow);
  }

  say(`Verified ${files.length} file(s): red ${red.length} / yellow ${yellow.length}.`);
  out({ red, yellow, green });
  return red.length ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`verify internal error: ${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

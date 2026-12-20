#!/usr/bin/env node
// VibeAll blindrun · checkpoint.mjs
// Pre-change snapshot: back up the files about to be edited into .vibeall/snapshots/<n>/,
// and record HEAD when git is available. Also scans target paths and the intended
// command for high-risk operations. Zero dependencies, Node 20+.
//
// Usage:
//   node .vibeall/core/scripts/checkpoint.mjs --files src/a.js,src/b.js [--command "git rebase -i"]
//   node .vibeall/core/scripts/checkpoint.mjs --restore 001
//
// Exit codes: 0 pass / 1 problem found (risk=HIGH) / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const ROOT = process.cwd();
const SNAP_ROOT = path.join(ROOT, '.vibeall', 'snapshots');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--files') out.files = argv[++i];
    else if (a === '--command') out.command = argv[++i];
    else if (a === '--restore') out.restore = argv[++i];
    else if (a === '--help' || a === '-h') out.help = true;
  }
  return out;
}

function out(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n', 'utf8');
}
function say(msg) {
  process.stderr.write(msg + '\n', 'utf8');
}

async function isGitRepo() {
  try {
    const { stdout } = await execFileP('git', ['rev-parse', '--is-inside-work-tree'], { cwd: ROOT });
    return stdout.trim() === 'true';
  } catch {
    return false;
  }
}

async function gitHead() {
  try {
    const { stdout } = await execFileP('git', ['rev-parse', 'HEAD'], { cwd: ROOT });
    return stdout.trim();
  } catch {
    return null;
  }
}

async function gitDirty() {
  try {
    const { stdout } = await execFileP('git', ['status', '--porcelain'], { cwd: ROOT });
    return stdout.trim().length > 0;
  } catch {
    return false;
  }
}

async function nextSeq() {
  let existing = [];
  try {
    existing = await fs.readdir(SNAP_ROOT, { withFileTypes: true });
  } catch {
    return '001';
  }
  let max = 0;
  for (const e of existing) {
    if (!e.isDirectory()) continue;
    const n = parseInt(e.name, 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return String(max + 1).padStart(3, '0');
}

const HIGH_PATH = [
  { re: /(^|[\\/])\.env(\.|$)/i, why: 'environment file (.env)' },
  { re: /(\.pem|\.key|\.p12|\.pfx)$/i, why: 'certificate / private key file' },
  { re: /(^|[\\/])id_(rsa|ed25519|ecdsa)(\.|$)/i, why: 'SSH private key' },
  { re: /(secret|credential|apikey|api-key|token)/i, why: 'likely secret / credential file' },
  { re: /(^|[\\/])(auth|oauth|login|session)[\\/]/i, why: 'auth-related path' },
  { re: /(^|[\\/])(pay|payment|billing|checkout|invoice)[\\/]/i, why: 'payment / billing path' },
  { re: /(^|[\\/])(migrations?|schema\.(sql|prisma))[\\/]/i, why: 'database migration / schema path' },
];

const HIGH_CMD = [
  { re: /\bdrop\s+(table|database|schema)\b/i, why: 'DROP TABLE / DATABASE statement' },
  { re: /\btruncate\s+table\b/i, why: 'TRUNCATE TABLE statement' },
  { re: /\bdelete\s+from\b/i, why: 'DELETE FROM statement' },
  { re: /\b(migrate|migration|prisma\s+migrate|alembic)\b/i, why: 'migration command' },
  { re: /\brm\s+-[a-z]*r[a-z]*f|\brm\s+-[a-z]*f[a-z]*r\b/i, why: 'rm -rf recursive delete' },
  { re: /\breset\s+--hard\b/i, why: 'git reset --hard' },
  { re: /\bpush\s+.*--force\b|\bpush\s+-f\b/i, why: 'force push' },
  { re: /\bgit\s+clean\s+-[a-z]*f/i, why: 'git clean force delete of untracked files' },
];

function scanRisk(files, command) {
  const reasons = [];
  for (const f of files) {
    for (const p of HIGH_PATH) {
      if (p.re.test(f)) reasons.push(`path hit high-risk: ${f} (${p.why})`);
    }
  }
  if (command) {
    for (const p of HIGH_CMD) {
      if (p.re.test(command)) reasons.push(`command hit high-risk: ${p.why} -> ${command}`);
    }
  }
  return { risk: reasons.length ? 'HIGH' : 'LOW', reasons };
}

async function doCheckpoint(args) {
  const files = (args.files || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!files.length) {
    say('Missing --files (comma-separated paths); nothing was backed up.');
    out({ snapshot_id: null, backed_up: [], risk: 'UNKNOWN', reasons: ['no --files provided'] });
    return 2;
  }

  const seq = await nextSeq();
  const snapDir = path.join(SNAP_ROOT, seq);
  await fs.mkdir(snapDir, { recursive: true });

  const git = await isGitRepo();
  const head = git ? await gitHead() : null;
  const dirty = git ? await gitDirty() : null;

  const backedUp = [];
  const missing = [];
  for (const rel of files) {
    const abs = path.resolve(ROOT, rel);
    // Never escape the project directory.
    if (!abs.startsWith(ROOT + path.sep) && abs !== ROOT) {
      missing.push({ file: rel, reason: 'path is outside the project directory; skipped' });
      continue;
    }
    try {
      const stat = await fs.stat(abs);
      if (!stat.isFile()) {
        missing.push({ file: rel, reason: 'not a regular file' });
        continue;
      }
      const dest = path.join(snapDir, 'files', rel);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.copyFile(abs, dest);
      backedUp.push(rel);
    } catch (e) {
      if (e.code === 'ENOENT') missing.push({ file: rel, reason: 'file does not exist (may be new)' });
      else throw e;
    }
  }

  const { risk, reasons } = scanRisk(files, args.command);
  const meta = {
    snapshot_id: seq,
    created_at: new Date().toISOString(),
    git,
    head,
    worktree_dirty: dirty,
    command: args.command || null,
    files,
    backed_up: backedUp,
    risk,
    reasons,
  };
  await fs.writeFile(path.join(snapDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');

  say(
    `Snapshot ${seq} saved: backed up ${backedUp.length}/${files.length} file(s)` +
      (git ? `, HEAD ${String(head).slice(0, 8)}` : ' (not a git repo)') +
      '.'
  );
  if (risk === 'HIGH') say(`Risk HIGH: ${reasons.length} reason(s); confirm before editing.`);

  out({ snapshot_id: seq, backed_up: backedUp, risk, reasons, head: head ? head.slice(0, 12) : null, missing });
  return risk === 'HIGH' ? 1 : 0;
}

async function doRestore(id) {
  const snapDir = path.join(SNAP_ROOT, id);
  let meta;
  try {
    meta = JSON.parse(await fs.readFile(path.join(snapDir, 'meta.json'), 'utf8'));
  } catch {
    say(`Snapshot ${id} not found.`);
    out({ restored: [], snapshot_id: id, error: 'snapshot not found' });
    return 2;
  }
  const restored = [];
  const failed = [];
  for (const rel of meta.backed_up) {
    const src = path.join(snapDir, 'files', rel);
    const dest = path.resolve(ROOT, rel);
    try {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.copyFile(src, dest);
      restored.push(rel);
    } catch (e) {
      failed.push({ file: rel, reason: e.message });
    }
  }
  say(`Snapshot ${id} restored ${restored.length} file(s).`);
  out({ restored, failed, snapshot_id: id });
  return failed.length ? 1 : 0;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('Usage: checkpoint.mjs --files a.js,b.js [--command "..."] | --restore <id>');
    out({ usage: 'checkpoint.mjs --files <csv> [--command <cmd>] | --restore <id>' });
    return 0;
  }
  if (args.restore) return doRestore(args.restore);
  return doCheckpoint(args);
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`checkpoint internal error: ${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

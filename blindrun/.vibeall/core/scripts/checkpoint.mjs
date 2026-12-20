#!/usr/bin/env node
// VibeAll blindrun · checkpoint.mjs
// 改前存档：把待改文件备份到 .vibeall/snapshots/<序号>/，能读 git 时记录 HEAD。
// 同时对待改路径与拟执行命令做高危扫描。零依赖，Node 20+。
//
// 用法：
//   node .vibeall/core/scripts/checkpoint.mjs --files src/a.js,src/b.js [--command "git rebase -i"]
//   node .vibeall/core/scripts/checkpoint.mjs --restore 001
//
// 退出码：0 通过 / 1 发现问题（risk=HIGH）/ 2 脚本自身错误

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
  { re: /(^|[\\/])\.env(\.|$)/i, why: '.env 环境变量文件' },
  { re: /(\.pem|\.key|\.p12|\.pfx)$/i, why: '证书/私钥文件' },
  { re: /(^|[\\/])id_(rsa|ed25519|ecdsa)(\.|$)/i, why: 'SSH 私钥' },
  { re: /(secret|credential|apikey|api-key|token)/i, why: '疑似密钥/凭据文件' },
  { re: /(^|[\\/])(auth|oauth|login|session)[\\/]/i, why: '鉴权路径' },
  { re: /(^|[\\/])(pay|payment|billing|checkout|invoice)[\\/]/i, why: '支付/计费路径' },
  { re: /(^|[\\/])(migrations?|schema\.(sql|prisma))[\\/]/i, why: '数据库迁移/Schema 路径' },
];

const HIGH_CMD = [
  { re: /\bdrop\s+(table|database|schema)\b/i, why: '删表语句' },
  { re: /\btruncate\s+table\b/i, why: '清表语句' },
  { re: /\bdelete\s+from\b/i, why: 'delete from 语句' },
  { re: /\b(migrate|migration|prisma\s+migrate|alembic)\b/i, why: '迁移命令' },
  { re: /\brm\s+-[a-z]*r[a-z]*f|\brm\s+-[a-z]*f[a-z]*r\b/i, why: 'rm -rf 递归强删' },
  { re: /\breset\s+--hard\b/i, why: 'git reset --hard' },
  { re: /\bpush\s+.*--force\b|\bpush\s+-f\b/i, why: '强制推送' },
  { re: /\bgit\s+clean\s+-[a-z]*f/i, why: 'git clean 强删未跟踪文件' },
];

function scanRisk(files, command) {
  const reasons = [];
  for (const f of files) {
    for (const p of HIGH_PATH) {
      if (p.re.test(f)) reasons.push(`文件命中高危：${f}（${p.why}）`);
    }
  }
  if (command) {
    for (const p of HIGH_CMD) {
      if (p.re.test(command)) reasons.push(`命令命中高危：${p.why} → ${command}`);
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
    say('缺少 --files（逗号分隔路径），未做任何备份。');
    out({ snapshot_id: null, backed_up: [], risk: 'UNKNOWN', reasons: ['未提供 --files'] });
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
    // 不允许跳出项目目录
    if (!abs.startsWith(ROOT + path.sep) && abs !== ROOT) {
      missing.push({ file: rel, reason: '路径在项目目录之外，已跳过' });
      continue;
    }
    try {
      const stat = await fs.stat(abs);
      if (!stat.isFile()) {
        missing.push({ file: rel, reason: '不是普通文件' });
        continue;
      }
      const dest = path.join(snapDir, 'files', rel);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.copyFile(abs, dest);
      backedUp.push(rel);
    } catch (e) {
      if (e.code === 'ENOENT') missing.push({ file: rel, reason: '文件不存在（可能是新建）' });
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

  say(`快照 ${seq} 已存：备份 ${backedUp.length}/${files.length} 个文件${git ? `，HEAD ${String(head).slice(0, 8)}` : '（非 git 仓库）'}。`);
  if (risk === 'HIGH') say(`风险 HIGH：${reasons.length} 条，建议人工确认后再改。`);

  out({ snapshot_id: seq, backed_up: backedUp, risk, reasons, head: head ? head.slice(0, 12) : null, missing });
  return risk === 'HIGH' ? 1 : 0;
}

async function doRestore(id) {
  const snapDir = path.join(SNAP_ROOT, id);
  let meta;
  try {
    meta = JSON.parse(await fs.readFile(path.join(snapDir, 'meta.json'), 'utf8'));
  } catch {
    say(`找不到快照 ${id}。`);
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
  say(`快照 ${id} 已还原 ${restored.length} 个文件。`);
  out({ restored, failed, snapshot_id: id });
  return failed.length ? 1 : 0;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('用法: checkpoint.mjs --files a.js,b.js [--command "..."] | --restore <id>');
    out({ usage: 'checkpoint.mjs --files <csv> [--command <cmd>] | --restore <id>' });
    return 0;
  }
  if (args.restore) return doRestore(args.restore);
  return doCheckpoint(args);
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`checkpoint 自身错误：${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

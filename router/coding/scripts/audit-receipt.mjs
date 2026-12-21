#!/usr/bin/env node
// VibeAll PA · audit-receipt.mjs
// Audit a worker receipt.json against done_when coverage, evidence path existence,
// and verify hash freshness against current files on disk.
// Zero dependencies, Node 20+.
//
// Usage:
//   node router/coding/scripts/audit-receipt.mjs --receipt receipt.json [--job-id <id>] [--status <status.json>] [--root <dir>]
//
// Exit codes: 0 verified / 1 fake or incomplete receipt / 2 script error

import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const VALID_VERDICTS = new Set(['pass', 'fail', 'blocked', 'skipped']);

const HELP = `Usage:
  node router/coding/scripts/audit-receipt.mjs --receipt <receipt.json> [--job-id <id>] [--status <status.json>] [--root <dir>]

Checks:
  1. Every expected done_when item has a verdict (must be "pass" to succeed).
  2. Every item has at least one evidence pointer whose target path exists.
  3. Recorded verify/file SHA-256 hashes match current files on disk (at least one hash required).

Exit codes: 0 pass / 1 mismatch or missing / 2 script error`;

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--receipt') opts.receipt = requireVal(argv, ++i, a);
    else if (a === '--job-id') opts.jobId = requireVal(argv, ++i, a);
    else if (a === '--status') opts.status = requireVal(argv, ++i, a);
    else if (a === '--root') opts.root = requireVal(argv, ++i, a);
    else throw new Error(`Unknown argument: ${a}`);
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

async function readJson(filePath) {
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

async function sha256File(absPath) {
  const buf = await fs.readFile(absPath);
  return createHash('sha256').update(buf).digest('hex');
}

function normalizeHash(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase().replace(/^sha256:/, '');
}

function stripLineSuffix(pointer) {
  const raw = pointer.trim();
  const hashMatch = raw.match(/^(.*)#L(\d+)(?:-L?\d+)?$/i);
  if (hashMatch) return { filePath: hashMatch[1], line: Number(hashMatch[2]) };
  const colonMatch = raw.match(/^(.*):(\d+)(?::\d+)?$/);
  if (colonMatch) return { filePath: colonMatch[1], line: Number(colonMatch[2]) };
  return { filePath: raw, line: null };
}

function normalizeEvidenceList(entry) {
  const raw = entry.evidence ?? entry.evidence_pointers ?? entry.pointers ?? null;
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  const outList = [];
  for (const ev of arr) {
    if (typeof ev === 'string' && ev.trim()) {
      const parsed = stripLineSuffix(ev);
      outList.push({ raw: ev.trim(), path: parsed.filePath, line: parsed.line, sha256: null });
    } else if (ev && typeof ev === 'object') {
      const pRaw = typeof ev.path === 'string' ? ev.path.trim() : '';
      if (!pRaw) continue;
      const parsed = stripLineSuffix(pRaw);
      const hash = normalizeHash(ev.sha256 ?? ev.hash ?? '');
      outList.push({
        raw: pRaw,
        path: parsed.filePath,
        line: typeof ev.line === 'number' ? ev.line : parsed.line,
        sha256: hash || null,
      });
    }
  }
  return outList;
}

async function checkFileExists(root, relOrAbs, lineNum) {
  const abs = path.isAbsolute(relOrAbs) ? relOrAbs : path.resolve(root, relOrAbs);
  let st;
  try {
    st = await fs.stat(abs);
  } catch {
    return { ok: false, abs, reason: 'path does not exist' };
  }
  if (!st.isFile() && !st.isDirectory()) {
    return { ok: false, abs, reason: 'path is not a regular file or directory' };
  }
  if (st.isFile() && lineNum !== null) {
    if (!Number.isInteger(lineNum) || lineNum < 1) {
      return { ok: false, abs, reason: `invalid line number ${lineNum}` };
    }
    if (st.size <= 5 * 1024 * 1024) {
      const buf = await fs.readFile(abs);
      if (!buf.includes(0)) {
        const lineCount = buf.toString('utf8').split(/\r?\n/).length;
        if (lineNum > lineCount) {
          return { ok: false, abs, reason: `line ${lineNum} exceeds file length (${lineCount})` };
        }
      }
    }
  }
  return { ok: true, abs, reason: null };
}

async function loadExpectedDoneWhen(root, opts, receipt) {
  if (opts.status) {
    const st = await readJson(path.resolve(opts.status));
    return { items: Array.isArray(st.done_when) ? st.done_when : [], source: opts.status };
  }
  const jobId = opts.jobId || (typeof receipt.job_id === 'string' ? receipt.job_id.trim() : '');
  if (jobId) {
    const statusPath = path.join(root, '.vibeall', 'dispatch', jobId, 'status.json');
    try {
      const st = await readJson(statusPath);
      return { items: Array.isArray(st.done_when) ? st.done_when : [], source: statusPath };
    } catch (err) {
      if (opts.jobId) throw new Error(`Cannot read status.json for job_id "${jobId}": ${err.message}`);
    }
  }
  if (Array.isArray(receipt.expected_done_when) && receipt.expected_done_when.length) {
    return { items: receipt.expected_done_when, source: 'receipt.expected_done_when' };
  }
  return { items: null, source: null };
}

function collectHashChecks(receipt, evidenceHashes) {
  const checks = [];
  const maps = [
    ['verify_hashes', receipt.verify_hashes],
    ['file_hashes', receipt.file_hashes],
    ['hashes', receipt.hashes],
    ['verify.file_hashes', receipt.verify && receipt.verify.file_hashes],
    ['verify.hashes', receipt.verify && receipt.verify.hashes],
  ];
  for (const [label, map] of maps) {
    if (!map || typeof map !== 'object' || Array.isArray(map)) continue;
    for (const [filePath, expected] of Object.entries(map)) {
      checks.push({ source: label, path: filePath, expected: normalizeHash(expected) });
    }
  }
  if (receipt.verify_receipt && typeof receipt.verify_receipt === 'object') {
    const p = receipt.verify_receipt.path || receipt.verify_receipt.file;
    const h = normalizeHash(receipt.verify_receipt.sha256 ?? receipt.verify_receipt.hash ?? '');
    if (p) checks.push({ source: 'verify_receipt', path: String(p), expected: h, isVerifyReceipt: true });
  } else if (typeof receipt.verify_receipt === 'string' && receipt.verify_receipt.trim()) {
    const h = normalizeHash(receipt.verify_receipt_sha256 ?? receipt.verify_sha256 ?? '');
    checks.push({ source: 'verify_receipt', path: receipt.verify_receipt.trim(), expected: h, isVerifyReceipt: true });
  }
  for (const eh of evidenceHashes) checks.push(eh);
  return checks;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    say(HELP);
    return 0;
  }
  if (!opts.receipt) throw new Error('Missing required argument: --receipt <receipt.json>');

  const root = path.resolve(opts.root || process.cwd());
  const receiptPath = path.resolve(opts.receipt);
  const receipt = await readJson(receiptPath);
  const jobId = opts.jobId || (typeof receipt.job_id === 'string' ? receipt.job_id.trim() : null);

  const failures = [];
  const receivedList = Array.isArray(receipt.done_when)
    ? receipt.done_when
    : (Array.isArray(receipt.items) ? receipt.items : (Array.isArray(receipt.results) ? receipt.results : null));

  if (!receivedList || !receivedList.length) {
    failures.push({
      check: 'done_when_coverage',
      item: 'done_when',
      message: 'receipt contains no done_when entries',
    });
  }

  const expectedMeta = await loadExpectedDoneWhen(root, opts, receipt);
  const expectedItems = expectedMeta.items;
  const receivedById = new Map();
  const evidenceHashes = [];
  let evidenceCount = 0;

  if (receivedList) {
    for (let i = 0; i < receivedList.length; i++) {
      const entry = receivedList[i];
      if (!entry || typeof entry !== 'object') {
        failures.push({
          check: 'done_when_entry',
          item: `index:${i}`,
          message: 'entry must be an object with id, verdict, and evidence',
        });
        continue;
      }
      const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `index:${i}`;
      receivedById.set(id, entry);

      const verdict = typeof entry.verdict === 'string' ? entry.verdict.trim().toLowerCase() : '';
      if (!VALID_VERDICTS.has(verdict)) {
        failures.push({
          check: 'verdict',
          item: id,
          message: `missing or invalid verdict (${JSON.stringify(entry.verdict ?? null)})`,
        });
      } else if (verdict !== 'pass') {
        failures.push({
          check: 'verdict',
          item: id,
          message: `verdict is "${verdict}", expected "pass"`,
        });
      }

      const evList = normalizeEvidenceList(entry);
      if (!evList.length) {
        failures.push({
          check: 'evidence_missing',
          item: id,
          message: 'no evidence pointer provided',
        });
      } else {
        for (const ev of evList) {
          evidenceCount++;
          const check = await checkFileExists(root, ev.path, ev.line);
          if (!check.ok) {
            failures.push({
              check: 'evidence_path',
              item: id,
              message: `evidence "${ev.raw}" invalid: ${check.reason}`,
            });
          }
          if (ev.sha256) {
            evidenceHashes.push({
              source: `evidence:${id}`,
              path: ev.path,
              expected: ev.sha256,
            });
          }
        }
      }
    }
  }

  if (expectedItems && expectedItems.length) {
    for (let i = 0; i < expectedItems.length; i++) {
      const exp = expectedItems[i];
      const expId = typeof exp === 'string' ? `DW-${i + 1}` : (exp && exp.id ? String(exp.id) : `DW-${i + 1}`);
      if (!receivedById.has(expId)) {
        failures.push({
          check: 'done_when_coverage',
          item: expId,
          message: `missing expected done_when item "${expId}" from ${expectedMeta.source}`,
        });
      }
    }
  } else if (!expectedItems) {
    failures.push({
      check: 'baseline_missing',
      item: 'done_when',
      message: 'no status.json or expected_done_when baseline found to verify full coverage',
    });
  }

  // Verify hashes against current files on disk.
  const hashChecks = collectHashChecks(receipt, evidenceHashes);
  if (!hashChecks.length) {
    failures.push({
      check: 'verify_hash_missing',
      item: 'verify_hashes',
      message: 'receipt includes no verify/file SHA-256 hashes to prove freshness',
    });
  }

  let verifiedHashes = 0;
  for (const hc of hashChecks) {
    if (!hc.expected || !/^[a-f0-9]{64}$/.test(hc.expected)) {
      failures.push({
        check: 'verify_hash_invalid',
        item: hc.path,
        message: `${hc.source} hash for "${hc.path}" is missing or not a 64-char sha256 hex digest`,
      });
      continue;
    }
    const abs = path.isAbsolute(hc.path) ? hc.path : path.resolve(root, hc.path);
    let actual;
    try {
      actual = await sha256File(abs);
    } catch {
      failures.push({
        check: 'verify_hash_missing_file',
        item: hc.path,
        message: `${hc.source} target "${hc.path}" cannot be read for hash check`,
      });
      continue;
    }
    verifiedHashes++;
    if (actual !== hc.expected) {
      failures.push({
        check: 'verify_hash_mismatch',
        item: hc.path,
        message: `${hc.source} hash mismatch for "${hc.path}" (expected ${hc.expected.slice(0, 12)}..., got ${actual.slice(0, 12)}...)`,
      });
      continue;
    }
    // If verify_receipt JSON embeds its own file_hashes map, verify those too.
    if (hc.isVerifyReceipt) {
      try {
        const vr = await readJson(abs);
        const nested = vr.file_hashes || vr.hashes;
        if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
          for (const [nPath, nHashRaw] of Object.entries(nested)) {
            const nHash = normalizeHash(nHashRaw);
            const nAbs = path.isAbsolute(nPath) ? nPath : path.resolve(root, nPath);
            let nActual;
            try {
              nActual = await sha256File(nAbs);
            } catch {
              failures.push({
                check: 'verify_hash_missing_file',
                item: nPath,
                message: `verify_receipt nested target "${nPath}" cannot be read`,
              });
              continue;
            }
            verifiedHashes++;
            if (nActual !== nHash) {
              failures.push({
                check: 'verify_hash_mismatch',
                item: nPath,
                message: `verify_receipt stale hash for "${nPath}" (expected ${nHash.slice(0, 12)}..., got ${nActual.slice(0, 12)}...)`,
              });
            }
          }
        }
      } catch {
        // Non-JSON verify receipt already passed raw SHA-256 check.
      }
    }
  }

  const ok = failures.length === 0;
  const payload = {
    ok,
    job_id: jobId,
    receipt_path: receiptPath,
    expected_source: expectedMeta.source,
    checked: {
      done_when_expected: expectedItems ? expectedItems.length : 0,
      done_when_received: receivedList ? receivedList.length : 0,
      evidence_pointers: evidenceCount,
      hashes_checked: verifiedHashes,
    },
    failures,
  };

  if (ok) {
    say(`Audit PASSED: ${payload.checked.done_when_received} item(s), ${evidenceCount} evidence pointer(s), ${verifiedHashes} hash(es) verified.`);
  } else {
    const failedItems = [...new Set(failures.map((f) => f.item))].join(', ');
    say(`Audit FAILED (${failures.length} issue(s)) on: ${failedItems}`);
  }
  out(payload);
  return ok ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    say(`audit-receipt error: ${err && err.message ? err.message : err}`);
    out({ ok: false, error: String(err && err.message ? err.message : err) });
    process.exit(2);
  });

#!/usr/bin/env node
// VibeAll PA · dispatch.mjs
// Validate a Brief v2 envelope (work-unit-model.md) and persist it to
// .vibeall/dispatch/<unit-id>/ as brief.json, brief.md, and status.json.
// Zero dependencies, Node 20+.
//
// Usage:
//   node scripts/dispatch.mjs --input brief.json [--root <dir>] [--files a,b]
//   node scripts/dispatch.mjs --stdin [--root <dir>]
//   node scripts/dispatch.mjs --unit-id <id> --domain <d> --unit-type <t> \
//     --risk-tier T1|T2|T3 --goal "..." --done-when "..." \
//     [--gate-plan script,human] [--max-attempts 2] [--return-format "..."] \
//     [--job-id <id>] [--files a,b] [--root <dir>]
//
// Single brief format: Brief v2, 9 required fields —
//   unit_id, domain, unit_type, risk_tier, goal, done_when,
//   gate_plan, budget, return_contract
// plus core context fields from references/work-unit-model.md:
//   parent_id, input_refs, boundary (allowed_writes/forbidden),
//   domain_ext (<= 4 fields).
//
// Output (stdout JSON): validation result, unit_id, paths, baseline snapshot, exit 0/1/2.
// Exit codes: 0 dispatched / 1 rejected (missing or non-checkable brief) / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);

const REQUIRED_FIELDS = [
  'unit_id', 'domain', 'unit_type', 'risk_tier', 'goal',
  'done_when', 'gate_plan', 'budget', 'return_contract',
];

const HELP = `Usage:
  node scripts/dispatch.mjs --input <brief.json> [--root <dir>] [--files a,b]
  node scripts/dispatch.mjs --stdin [--root <dir>]
  node scripts/dispatch.mjs --unit-id <id> --domain <d> --unit-type <t> --risk-tier T1|T2|T3 \\
    --goal "..." --done-when "..." [--gate-plan script,human] [--max-attempts 2] \\
    [--return-format "..."] [--files a,b] [--root <dir>]

Required Brief v2 fields (work-unit-model.md):
  unit_id, domain, unit_type, risk_tier, goal, done_when,
  gate_plan, budget (max_attempts), return_contract (format,
  summary_max_words, artifact_out_dir).

Exit codes: 0 pass / 1 rejected / 2 script error`;

function parseArgs(argv) {
  const opts = { doneWhen: [], files: [], gates: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--input') opts.input = requireVal(argv, ++i, a);
    else if (a === '--stdin') opts.stdin = true;
    else if (a === '--root') opts.root = requireVal(argv, ++i, a);
    else if (a === '--job-id' || a === '--unit-id') opts.unitId = requireVal(argv, ++i, a);
    else if (a === '--domain') opts.domain = requireVal(argv, ++i, a);
    else if (a === '--unit-type') opts.unitType = requireVal(argv, ++i, a);
    else if (a === '--risk-tier') opts.riskTier = requireVal(argv, ++i, a);
    else if (a === '--goal') opts.goal = requireVal(argv, ++i, a);
    else if (a === '--boundary') opts.boundary = requireVal(argv, ++i, a);
    else if (a === '--parent-id') opts.parentId = requireVal(argv, ++i, a);
    else if (a === '--return-format') opts.returnFormat = requireVal(argv, ++i, a);
    else if (a === '--gate-plan') {
      const csv = requireVal(argv, ++i, a);
      opts.gates.push(...csv.split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a === '--max-attempts') opts.maxAttempts = Number(requireVal(argv, ++i, a));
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
  return slug || 'unit';
}

function makeUnitId(goal) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '').replace('T', '-');
  return `${stamp}-${sanitizeSlug(goal)}`;
}

const VALID_UNIT_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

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

function normalizeGatePlan(raw) {
  if (Array.isArray(raw)) return raw.map((g) => String(g).trim()).filter(Boolean);
  if (nonEmptyString(raw)) return raw.split(',').map((g) => g.trim()).filter(Boolean);
  return [];
}

function normalizeBoundary(raw) {
  if (raw === undefined || raw === null) return { allowed_writes: [], forbidden: [] };
  if (nonEmptyString(raw)) return raw.trim();
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return {
      ...(Array.isArray(raw.allowed_writes) ? { allowed_writes: raw.allowed_writes } : {}),
      ...(Array.isArray(raw.forbidden) ? { forbidden: raw.forbidden } : {}),
      ...Object.fromEntries(Object.entries(raw).filter(([k]) => k !== 'allowed_writes' && k !== 'forbidden')),
    };
  }
  return raw;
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

function renderBriefMarkdown(brief) {
  const lines = [
    `# Work unit: ${brief.unit_id}`,
    '',
    `- domain: ${brief.domain}`,
    `- unit_type: ${brief.unit_type}`,
    `- risk_tier: ${brief.risk_tier}`,
    `- parent_id: ${brief.parent_id ?? 'null'}`,
    `- gate_plan: ${brief.gate_plan.join(', ')}`,
    `- budget.max_attempts: ${brief.budget.max_attempts}`,
    `- return_contract: ${brief.return_contract.format} (<= ${brief.return_contract.summary_max_words} words, artifacts: ${brief.return_contract.artifact_out_dir})`,
    '',
    '## Goal',
    '',
    brief.goal,
    '',
    '## Input refs',
    '',
    ...(brief.input_refs.length ? brief.input_refs.map((r) => `- ${r}`) : ['- (none)']),
    '',
    '## Boundary',
    '',
  ];
  if (typeof brief.boundary === 'string') {
    lines.push(brief.boundary);
  } else {
    lines.push('Allowed writes: ' + (brief.boundary.allowed_writes?.join(', ') || '(none)'));
    lines.push('Forbidden: ' + (brief.boundary.forbidden?.join(', ') || '(none)'));
    for (const [k, v] of Object.entries(brief.boundary)) {
      if (k !== 'allowed_writes' && k !== 'forbidden') lines.push(`${k}: ${JSON.stringify(v)}`);
    }
  }
  lines.push('', '## Done When', '');
  for (const item of brief.done_when) {
    const tag = item.mechanical ? '[mechanical]' : '[manual]';
    lines.push(`- ${item.id} ${tag} ${item.text}`);
    if (item.check) lines.push(`  - Check: \`${item.check}\``);
  }
  lines.push('', '## Callback / return contract', '');
  lines.push('Status summary only (status, artifact_ref, receipt_ref, gate_needed, next_owner); full evidence in artifact_out_dir.');
  lines.push('');
  return lines.join('\n');
}

function assembleBrief(opts, raw) {
  const goal = nonEmptyString(opts.goal) ? opts.goal.trim() : (nonEmptyString(raw.goal) ? raw.goal.trim() : '');
  const domain = nonEmptyString(opts.domain) ? opts.domain.trim() : (nonEmptyString(raw.domain) ? raw.domain.trim() : '');
  const unitType = nonEmptyString(opts.unitType) ? opts.unitType.trim() : (nonEmptyString(raw.unit_type) ? raw.unit_type.trim() : '');
  const riskTier = nonEmptyString(opts.riskTier) ? opts.riskTier.trim() : (nonEmptyString(raw.risk_tier) ? raw.risk_tier.trim() : '');
  const unitId = nonEmptyString(opts.unitId)
    ? opts.unitId.trim()
    : (nonEmptyString(raw.unit_id) ? raw.unit_id.trim()
      : (nonEmptyString(raw.job_id) ? raw.job_id.trim() : makeUnitId(goal)));

  const boundary = opts.boundary !== undefined
    ? normalizeBoundary(opts.boundary)
    : normalizeBoundary(raw.boundary);
  const parentId = nonEmptyString(opts.parentId) ? opts.parentId.trim() : (raw.parent_id ?? null);
  const inputRefs = Array.isArray(raw.input_refs)
    ? raw.input_refs.filter(nonEmptyString).map((s) => s.trim())
    : [];
  const gates = opts.gates.length ? opts.gates : normalizeGatePlan(raw.gate_plan);

  const rcSource = (raw.return_contract && typeof raw.return_contract === 'object' && !Array.isArray(raw.return_contract))
    ? raw.return_contract : {};
  const rcFormat = nonEmptyString(opts.returnFormat) ? opts.returnFormat.trim() : (nonEmptyString(rcSource.format) ? rcSource.format.trim() : '');
  const summaryMaxWords = Number.isFinite(Number(rcSource.summary_max_words)) && Number(rcSource.summary_max_words) >= 1
    ? Number(rcSource.summary_max_words)
    : 200;
  const artifactOutDir = nonEmptyString(rcSource.artifact_out_dir)
    ? rcSource.artifact_out_dir.trim()
    : `.vibeall/dispatch/${unitId}/artifacts`;

  const budgetSource = (raw.budget && typeof raw.budget === 'object' && !Array.isArray(raw.budget)) ? raw.budget : {};
  const maxAttempts = opts.maxAttempts !== undefined ? opts.maxAttempts : budgetSource.max_attempts;

  const doneWhenSource = opts.doneWhen.length ? opts.doneWhen : raw.done_when;
  const baselineFiles = opts.files.length
    ? opts.files
    : (Array.isArray(raw.files) ? raw.files.filter(nonEmptyString).map((s) => s.trim()) : []);

  return {
    unitId, goal, domain, unitType, riskTier, boundary, parentId, inputRefs,
    gates, rcFormat, summaryMaxWords, artifactOutDir, maxAttempts,
    doneWhenSource, baselineFiles, domainExt: raw.domain_ext,
  };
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

  const a = assembleBrief(opts, raw);
  const errors = [];
  for (const f of REQUIRED_FIELDS) {
    if (f === 'unit_id') { if (!a.unitId) errors.push('missing required field: unit_id'); }
    else if (f === 'domain') { if (!a.domain) errors.push('missing required field: domain'); }
    else if (f === 'unit_type') { if (!a.unitType) errors.push('missing required field: unit_type'); }
    else if (f === 'risk_tier') { if (!a.riskTier) errors.push('missing required field: risk_tier'); }
    else if (f === 'goal') { if (!a.goal) errors.push('missing required field: goal'); }
    else if (f === 'done_when') { if (a.doneWhenSource === undefined) errors.push('missing required field: done_when'); }
    else if (f === 'gate_plan') { if (!a.gates.length) errors.push('missing required field: gate_plan'); }
    else if (f === 'budget') { if (a.maxAttempts === undefined || a.maxAttempts === null) errors.push('missing required field: budget.max_attempts'); }
    else if (f === 'return_contract') { if (!a.rcFormat) errors.push('missing required field: return_contract.format'); }
  }

  if (a.riskTier && !['T1', 'T2', 'T3'].includes(a.riskTier)) {
    errors.push('risk_tier must be T1|T2|T3');
  }
  if (a.domainExt && typeof a.domainExt === 'object' && !Array.isArray(a.domainExt) && Object.keys(a.domainExt).length > 4) {
    errors.push('domain_ext over 4 fields');
  }
  if (a.maxAttempts !== undefined && !(Number(a.maxAttempts) >= 1)) {
    errors.push('budget.max_attempts must be >= 1');
  }
  if (a.riskTier === 'T3' && a.gates.length && !a.gates.some((g) => String(g).startsWith('human'))) {
    errors.push('T3 requires a human gate in gate_plan');
  }

  const normalized = normalizeDoneWhen(a.doneWhenSource);
  if (a.doneWhenSource !== undefined) {
    if (normalized.error) errors.push(normalized.error);
    else if (!normalized.items.length) errors.push('done_when must contain at least one item');
    else if (!normalized.items.some((i) => i.mechanical)) {
      errors.push('done_when must include at least one mechanically checkable item');
    }
  }

  if (a.unitId && (!VALID_UNIT_ID.test(a.unitId) || a.unitId.includes('..'))) {
    errors.push(`invalid unit_id: ${a.unitId}`);
  }

  if (errors.length) {
    say(`Rejected brief: ${errors.join('; ')}`);
    out({ ok: false, unit_id: a.unitId, errors });
    return 1;
  }

  const brief = {
    unit_id: a.unitId,
    parent_id: a.parentId,
    domain: a.domain,
    unit_type: a.unitType,
    risk_tier: a.riskTier,
    goal: a.goal,
    input_refs: a.inputRefs,
    boundary: a.boundary,
    done_when: normalized.items,
    gate_plan: a.gates,
    budget: { max_attempts: Number(a.maxAttempts) },
    return_contract: {
      format: a.rcFormat,
      summary_max_words: a.summaryMaxWords,
      artifact_out_dir: a.artifactOutDir,
    },
    ...(a.domainExt && typeof a.domainExt === 'object' && !Array.isArray(a.domainExt)
      ? { domain_ext: a.domainExt } : {}),
  };

  const baseline = (await gitInfo(root)) || (await mtimeBaseline(root, a.baselineFiles));
  const createdAt = new Date().toISOString();
  const relDir = path.join('.vibeall', 'dispatch', a.unitId);
  const absDir = path.join(root, relDir);
  await fs.mkdir(absDir, { recursive: true });

  const briefJsonRel = path.join(relDir, 'brief.json').replaceAll(path.sep, '/');
  const briefMdRel = path.join(relDir, 'brief.md').replaceAll(path.sep, '/');
  const statusRel = path.join(relDir, 'status.json').replaceAll(path.sep, '/');

  const statusObj = {
    job_id: a.unitId,
    unit_id: a.unitId,
    status: 'dispatched',
    created_at: createdAt,
    brief_path: briefMdRel,
    brief_json_path: briefJsonRel,
    baseline,
    done_when: normalized.items,
    done_when_count: normalized.items.length,
    mechanical_count: normalized.items.filter((i) => i.mechanical).length,
  };

  await fs.writeFile(path.join(absDir, 'brief.json'), JSON.stringify(brief, null, 2) + '\n', 'utf8');
  await fs.writeFile(path.join(absDir, 'brief.md'), renderBriefMarkdown(brief), 'utf8');
  await fs.writeFile(path.join(absDir, 'status.json'), JSON.stringify(statusObj, null, 2) + '\n', 'utf8');

  say(`Dispatched ${a.unitId} (${statusObj.mechanical_count}/${statusObj.done_when_count} mechanical) -> ${briefJsonRel}`);
  out({
    ok: true,
    job_id: a.unitId,
    unit_id: a.unitId,
    brief_path: briefMdRel,
    brief_json_path: briefJsonRel,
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

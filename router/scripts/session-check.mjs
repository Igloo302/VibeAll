#!/usr/bin/env node
// VibeAll PA · session-check.mjs
// Read .vibeall/state.json and .vibeall/dispatch/<job-id>/status.json and
// emit raw session continuity signals ONLY. No advice, no interpretation.
// Zero dependencies, Node 20+.
//
// Usage:
//   node scripts/session-check.mjs [--root <dir>] [--state <path>] [--project <id>] [--job-id <id>]
//
// Output (stdout JSON):
//   signal           "PROJECT_SWITCH" | "UNFINISHED_JOB" | "OK"
//   signals          array of triggered signal strings (or ["OK"])
//   state_present    boolean
//   state_path       relative or provided path to state.json
//   current_project  string | null
//   expected_project string | null
//   job_id           string | null
//   job_status       string | null
//
// Dispatch status.json is authoritative for its job: legal terminal states are
// done | rejected | inconclusive | superseded | rolled_back | escalated.
// Exit codes: 0 signal emitted / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';

const TERMINAL_STATUSES = new Set([
  'done',
  'rejected',
  'inconclusive',
  'superseded',
  'rolled_back',
  'escalated',
  // legacy state.json aliases kept for older projects
  'completed',
  'verified',
  'cancelled',
  'canceled',
  'archived',
  'aborted',
  'idle',
  'none',
]);

const HELP = `Usage:
  node scripts/session-check.mjs [--root <dir>] [--state <path>] [--project <id>] [--job-id <id>]

Emits signal JSON only: PROJECT_SWITCH | UNFINISHED_JOB | OK.
Terminal dispatch states: done | rejected | inconclusive | superseded | rolled_back | escalated.
Exit codes: 0 ok / 2 script error`;

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--root') opts.root = requireVal(argv, ++i, a);
    else if (a === '--state') opts.state = requireVal(argv, ++i, a);
    else if (a === '--project') opts.project = requireVal(argv, ++i, a);
    else if (a === '--job-id') opts.jobId = requireVal(argv, ++i, a);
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

function strOrNull(v) {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function isTerminal(status) {
  return TERMINAL_STATUSES.has(String(status || '').trim().toLowerCase());
}

function jobIdOf(v) {
  if (typeof v === 'string') return strOrNull(v);
  if (v && typeof v === 'object') return strOrNull(v.id ?? v.job_id ?? v.unit_id);
  return null;
}

function statusOf(v, fallback) {
  if (v && typeof v === 'object') return strOrNull(v.status ?? v.outcome ?? v.terminal_state) || fallback;
  return fallback;
}

function collectStateJobRefs(state) {
  const refs = [];
  const push = (id, status) => {
    if (id) refs.push({ id, status: strOrNull(status) });
  };
  push(jobIdOf(state.unfinished_job), statusOf(state.unfinished_job, strOrNull(state.job_status) || 'unfinished'));
  // active_job may be a bare id/runtime object with no status of its own;
  // top-level job_status is the fallback and must be honored so a terminal
  // top-level status closes the job instead of leaving it UNFINISHED.
  push(jobIdOf(state.active_job), statusOf(state.active_job, strOrNull(state.job_status) || 'active'));
  push(strOrNull(state.job_id), strOrNull(state.job_status));
  push(strOrNull(state.dispatch_job_id), strOrNull(state.dispatch_status));
  push(strOrNull(state.current_job_id), strOrNull(state.current_job_status));
  if (Array.isArray(state.jobs)) {
    for (const job of state.jobs) push(jobIdOf(job), statusOf(job, null));
  }
  return refs;
}

function findUnfinishedJob(state) {
  if (state.unfinished_job) {
    if (typeof state.unfinished_job === 'string' && state.unfinished_job.trim()) {
      const st = strOrNull(state.job_status) || 'unfinished';
      if (!isTerminal(st)) return { id: state.unfinished_job.trim(), status: st };
    }
    if (typeof state.unfinished_job === 'object') {
      // Same fallback as active_job and collectStateJobRefs: an unfinished_job
      // object with no status of its own inherits top-level job_status, so a
      // terminal status closes the job instead of leaving it UNFINISHED.
      const st = strOrNull(state.unfinished_job.status) || strOrNull(state.job_status) || 'unfinished';
      if (!isTerminal(st)) {
        return {
          id: strOrNull(state.unfinished_job.id ?? state.unfinished_job.job_id),
          status: st,
        };
      }
    }
  }

  if (state.active_job) {
    if (typeof state.active_job === 'string' && state.active_job.trim()) {
      const st = strOrNull(state.job_status) || 'active';
      if (!isTerminal(st)) return { id: state.active_job.trim(), status: st };
    } else if (typeof state.active_job === 'object') {
      const st = strOrNull(state.active_job.status) || strOrNull(state.job_status) || 'active';
      if (!isTerminal(st)) {
        return {
          id: strOrNull(state.active_job.id ?? state.active_job.job_id),
          status: st,
        };
      }
    }
  }

  const topJobId = strOrNull(state.job_id);
  const topJobStatus = strOrNull(state.job_status);
  if (topJobId && topJobStatus && !isTerminal(topJobStatus)) {
    return { id: topJobId, status: topJobStatus };
  }

  if (Array.isArray(state.jobs)) {
    for (const job of state.jobs) {
      if (!job || typeof job !== 'object') continue;
      const st = strOrNull(job.status);
      if (st && !isTerminal(st)) {
        return {
          id: strOrNull(job.id ?? job.job_id),
          status: st,
        };
      }
    }
  }

  return null;
}

async function readDispatchStatus(root, jobId) {
  if (!jobId || !VALID_JOB_ID.test(jobId)) return null;
  const statusPath = path.join(root, '.vibeall', 'dispatch', jobId, 'status.json');
  try {
    const parsed = JSON.parse(await fs.readFile(statusPath, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      id: strOrNull(parsed.unit_id) || strOrNull(parsed.job_id) || jobId,
      status: strOrNull(parsed.status ?? parsed.outcome ?? parsed.terminal_state) || 'dispatched',
    };
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
}

const VALID_JOB_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

async function listDispatchStatuses(root) {
  const dir = path.join(root, '.vibeall', 'dispatch');
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }
  const results = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const parsed = await readDispatchStatus(root, entry.name);
    if (parsed) results.push(parsed);
  }
  return results;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    say(HELP);
    return 0;
  }

  const root = path.resolve(opts.root || process.cwd());
  const statePath = opts.state ? path.resolve(opts.state) : path.join(root, '.vibeall', 'state.json');
  const displayPath = opts.state || path.relative(root, statePath).replaceAll(path.sep, '/') || '.vibeall/state.json';
  const currentProject = strOrNull(opts.project);

  let state = null;
  let statePresent = false;
  try {
    const raw = await fs.readFile(statePath, 'utf8');
    state = JSON.parse(raw);
    statePresent = true;
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      statePresent = false;
    } else {
      throw err;
    }
  }

  const dispatchStatuses = await listDispatchStatuses(root);
  const dispatchById = new Map(dispatchStatuses.map((d) => [d.id, d]));
  const explicitId = strOrNull(opts.jobId);
  const explicitDispatch = explicitId ? await readDispatchStatus(root, explicitId) : null;
  if (explicitDispatch) dispatchById.set(explicitDispatch.id, explicitDispatch);

  // Resolve unfinished jobs: dispatch/<job-id>/status.json is authoritative
  // for any job it describes (including terminal non-done closes).
  // --job-id scopes the job check to that single unit.
  const stateRefs = state && typeof state === 'object' ? collectStateJobRefs(state) : [];
  let refs;
  if (explicitId) {
    refs = [{ id: explicitId, status: explicitDispatch ? explicitDispatch.status : null }];
    for (const ref of stateRefs) if (ref.id === explicitId) refs.push(ref);
  } else {
    refs = [...stateRefs, ...dispatchStatuses.map((d) => ({ id: d.id, status: d.status }))];
  }

  const seen = new Set();
  let unfinished = null;
  for (const ref of refs) {
    if (!ref.id || seen.has(ref.id)) continue;
    seen.add(ref.id);
    const dispatch = dispatchById.get(ref.id);
    const status = dispatch ? dispatch.status : ref.status;
    if (!status || isTerminal(status)) continue;
    unfinished = { id: ref.id, status };
    break;
  }
  // Fallback for legacy state.json shapes with no job id attached to a status.
  if (!unfinished && !explicitId && state && typeof state === 'object') {
    unfinished = findUnfinishedJob(state);
    if (unfinished && dispatchById.has(unfinished.id)) {
      const dispatch = dispatchById.get(unfinished.id);
      if (isTerminal(dispatch.status)) unfinished = null;
    }
  }
  if (!unfinished && explicitId && explicitDispatch && !isTerminal(explicitDispatch.status)) {
    unfinished = explicitDispatch;
  }

  const expectedProject = state && typeof state === 'object'
    ? strOrNull(state.active_project ?? state.project) : null;
  const pendingProject = state && typeof state === 'object' ? strOrNull(state.pending_project) : null;
  const triggers = [];

  const switched =
    (state && typeof state === 'object' && (state.project_switch === true || state.switched === true)) ||
    (currentProject !== null && expectedProject !== null && currentProject !== expectedProject) ||
    (pendingProject !== null && expectedProject !== null && pendingProject !== expectedProject);

  if (switched) triggers.push('PROJECT_SWITCH');
  if (unfinished) triggers.push('UNFINISHED_JOB');

  const signal = triggers.length ? triggers[0] : 'OK';
  const stateJobId = state && typeof state === 'object'
    ? (strOrNull(state.job_id) || jobIdOf(state.unfinished_job) || jobIdOf(state.active_job))
    : null;
  const authoritative = explicitDispatch
    || (stateJobId ? dispatchById.get(stateJobId) : null)
    || null;

  const payload = {
    signal,
    signals: triggers.length ? triggers : ['OK'],
    state_present: statePresent,
    state_path: displayPath,
    current_project: currentProject,
    expected_project: expectedProject,
    job_id: unfinished ? unfinished.id : (authoritative?.id ?? strOrNull(explicitId || stateJobId)),
    job_status: unfinished ? unfinished.status : (authoritative?.status ?? strOrNull(state && typeof state === 'object' ? state.job_status : null)),
  };

  say(signal);
  out(payload);
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    say(`session-check error: ${err && err.message ? err.message : err}`);
    out({ error: String(err && err.message ? err.message : err) });
    process.exit(2);
  });

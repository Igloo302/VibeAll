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
// done | stopped:<reason> (rejected | inconclusive | superseded | rolled_back |
// escalated) or bare reason aliases. Future-dated waiting entries carrying
// waiting_for + next_check_date (YYYY-MM-DD) do not emit UNFINISHED_JOB;
// zombie or overdue waiting entries do.
// Exit codes: 0 signal emitted / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';

const STOPPED_REASONS = new Set([
  'rejected',
  'inconclusive',
  'superseded',
  'rolled_back',
  'escalated',
]);

const TERMINAL_STATUSES = new Set([
  'done',
  ...STOPPED_REASONS,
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
Terminal dispatch states: done | stopped:<reason> (rejected | inconclusive | superseded | rolled_back | escalated) | bare reason aliases.
Waiting states with waiting_for + future next_check_date (YYYY-MM-DD) are deferred.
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
  const s = String(status || '').trim().toLowerCase();
  if (TERMINAL_STATUSES.has(s)) return true;
  if (s.startsWith('stopped:')) {
    return STOPPED_REASONS.has(s.slice('stopped:'.length).trim());
  }
  return false;
}

function normalizeStatus(rawStatus, obj) {
  const st = strOrNull(rawStatus);
  if (!st) return null;
  if (st.toLowerCase() === 'stopped' && obj && typeof obj === 'object') {
    const reason = strOrNull(obj.reason ?? obj.stop_reason);
    if (reason) return `stopped:${reason.toLowerCase()}`;
  }
  return st;
}

function waitingFieldsOf(v, fallback) {
  const src = v && typeof v === 'object' ? v : null;
  const fb = fallback && typeof fallback === 'object' ? fallback : null;
  return {
    waiting_for: (src && strOrNull(src.waiting_for ?? src.owner ?? src.wait_condition))
      || (fb && strOrNull(fb.waiting_for ?? fb.owner ?? fb.wait_condition))
      || null,
    next_check_date: (src && strOrNull(src.next_check_date ?? src.wake_at))
      || (fb && strOrNull(fb.next_check_date ?? fb.wake_at))
      || null,
  };
}

function isValidYmd(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(d.getTime())) return null;
  const roundTrip = d.toISOString().slice(0, 10);
  return roundTrip === `${m[1]}-${m[2]}-${m[3]}` ? roundTrip : null;
}

function isDeferredWaiting(entry) {
  if (!entry || typeof entry !== 'object') return false;
  if (String(entry.status || '').trim().toLowerCase() !== 'waiting') return false;
  if (!strOrNull(entry.waiting_for)) return false;
  const ymd = isValidYmd(entry.next_check_date);
  if (!ymd) return false;
  const today = new Date().toISOString().slice(0, 10);
  return ymd > today;
}

function jobIdOf(v) {
  if (typeof v === 'string') return strOrNull(v);
  if (v && typeof v === 'object') return strOrNull(v.id ?? v.job_id ?? v.unit_id);
  return null;
}

function statusOf(v, fallback) {
  if (v && typeof v === 'object') {
    return normalizeStatus(v.status ?? v.outcome ?? v.terminal_state, v) || fallback;
  }
  return fallback;
}

function collectStateJobRefs(state) {
  const refs = [];
  const push = (id, status, waiting) => {
    if (id) {
      refs.push({
        id,
        status: strOrNull(status),
        waiting_for: waiting ? waiting.waiting_for : null,
        next_check_date: waiting ? waiting.next_check_date : null,
      });
    }
  };
  push(
    jobIdOf(state.unfinished_job),
    statusOf(state.unfinished_job, normalizeStatus(state.job_status, state) || 'unfinished'),
    waitingFieldsOf(state.unfinished_job, state),
  );
  // active_job may be a bare id/runtime object with no status of its own;
  // top-level job_status is the fallback and must be honored so a terminal
  // top-level status closes the job instead of leaving it UNFINISHED.
  push(
    jobIdOf(state.active_job),
    statusOf(state.active_job, normalizeStatus(state.job_status, state) || 'active'),
    waitingFieldsOf(state.active_job, state),
  );
  push(strOrNull(state.job_id), normalizeStatus(state.job_status, state), waitingFieldsOf(state));
  push(strOrNull(state.dispatch_job_id), strOrNull(state.dispatch_status), null);
  push(strOrNull(state.current_job_id), strOrNull(state.current_job_status), null);
  if (Array.isArray(state.jobs)) {
    for (const job of state.jobs) {
      push(jobIdOf(job), statusOf(job, null), waitingFieldsOf(job));
    }
  }
  return refs;
}

function findUnfinishedJob(state) {
  if (state.unfinished_job) {
    if (typeof state.unfinished_job === 'string' && state.unfinished_job.trim()) {
      const st = normalizeStatus(state.job_status, state) || 'unfinished';
      const entry = { id: state.unfinished_job.trim(), status: st, ...waitingFieldsOf(state) };
      if (!isTerminal(st) && !isDeferredWaiting(entry)) return { id: entry.id, status: st };
    }
    if (typeof state.unfinished_job === 'object') {
      // Same fallback as active_job and collectStateJobRefs: an unfinished_job
      // object with no status of its own inherits top-level job_status, so a
      // terminal status closes the job instead of leaving it UNFINISHED.
      const st = normalizeStatus(state.unfinished_job.status, state.unfinished_job)
        || normalizeStatus(state.job_status, state)
        || 'unfinished';
      const entry = {
        id: strOrNull(state.unfinished_job.id ?? state.unfinished_job.job_id),
        status: st,
        ...waitingFieldsOf(state.unfinished_job, state),
      };
      if (!isTerminal(st) && !isDeferredWaiting(entry)) {
        return { id: entry.id, status: st };
      }
    }
  }

  if (state.active_job) {
    if (typeof state.active_job === 'string' && state.active_job.trim()) {
      const st = normalizeStatus(state.job_status, state) || 'active';
      const entry = { id: state.active_job.trim(), status: st, ...waitingFieldsOf(state) };
      if (!isTerminal(st) && !isDeferredWaiting(entry)) return { id: entry.id, status: st };
    } else if (typeof state.active_job === 'object') {
      const st = normalizeStatus(state.active_job.status, state.active_job)
        || normalizeStatus(state.job_status, state)
        || 'active';
      const entry = {
        id: strOrNull(state.active_job.id ?? state.active_job.job_id),
        status: st,
        ...waitingFieldsOf(state.active_job, state),
      };
      if (!isTerminal(st) && !isDeferredWaiting(entry)) {
        return { id: entry.id, status: st };
      }
    }
  }

  const topJobId = strOrNull(state.job_id);
  const topJobStatus = normalizeStatus(state.job_status, state);
  if (topJobId && topJobStatus) {
    const entry = { id: topJobId, status: topJobStatus, ...waitingFieldsOf(state) };
    if (!isTerminal(topJobStatus) && !isDeferredWaiting(entry)) {
      return { id: topJobId, status: topJobStatus };
    }
  }

  if (Array.isArray(state.jobs)) {
    for (const job of state.jobs) {
      if (!job || typeof job !== 'object') continue;
      const st = normalizeStatus(job.status, job);
      if (!st) continue;
      const entry = { id: strOrNull(job.id ?? job.job_id), status: st, ...waitingFieldsOf(job) };
      if (!isTerminal(st) && !isDeferredWaiting(entry)) {
        return { id: entry.id, status: st };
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
      status: normalizeStatus(parsed.status ?? parsed.outcome ?? parsed.terminal_state, parsed) || 'dispatched',
      ...waitingFieldsOf(parsed),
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
    refs = [{
      id: explicitId,
      status: explicitDispatch ? explicitDispatch.status : null,
      waiting_for: explicitDispatch ? explicitDispatch.waiting_for : null,
      next_check_date: explicitDispatch ? explicitDispatch.next_check_date : null,
    }];
    for (const ref of stateRefs) if (ref.id === explicitId) refs.push(ref);
  } else {
    refs = [...stateRefs, ...dispatchStatuses];
  }

  const seen = new Set();
  let unfinished = null;
  for (const ref of refs) {
    if (!ref.id || seen.has(ref.id)) continue;
    seen.add(ref.id);
    const dispatch = dispatchById.get(ref.id);
    const effective = dispatch || ref;
    const status = effective.status;
    if (!status || isTerminal(status) || isDeferredWaiting(effective)) continue;
    unfinished = { id: ref.id, status };
    break;
  }
  // Fallback for legacy state.json shapes with no job id attached to a status.
  if (!unfinished && !explicitId && state && typeof state === 'object') {
    unfinished = findUnfinishedJob(state);
    if (unfinished && dispatchById.has(unfinished.id)) {
      const dispatch = dispatchById.get(unfinished.id);
      if (isTerminal(dispatch.status) || isDeferredWaiting(dispatch)) unfinished = null;
    }
  }
  if (!unfinished && explicitId && explicitDispatch
    && !isTerminal(explicitDispatch.status) && !isDeferredWaiting(explicitDispatch)) {
    unfinished = { id: explicitDispatch.id, status: explicitDispatch.status };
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

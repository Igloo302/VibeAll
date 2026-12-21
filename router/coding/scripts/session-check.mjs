#!/usr/bin/env node
// VibeAll PA · session-check.mjs
// Read .vibeall/state.json and emit raw session continuity signals ONLY.
// No advice, no interpretation, no judgment. Zero dependencies, Node 20+.
//
// Usage:
//   node router/coding/scripts/session-check.mjs [--root <dir>] [--state <path>] [--project <id>]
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
// Exit codes: 0 signal emitted / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';

const TERMINAL_STATUSES = new Set([
  'done',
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
  node router/coding/scripts/session-check.mjs [--root <dir>] [--state <path>] [--project <id>]

Emits signal JSON only: PROJECT_SWITCH | UNFINISHED_JOB | OK.
Exit codes: 0 ok / 2 script error`;

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--root') opts.root = requireVal(argv, ++i, a);
    else if (a === '--state') opts.state = requireVal(argv, ++i, a);
    else if (a === '--project') opts.project = requireVal(argv, ++i, a);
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

function findUnfinishedJob(state) {
  if (state.unfinished_job) {
    if (typeof state.unfinished_job === 'string' && state.unfinished_job.trim()) {
      return { id: state.unfinished_job.trim(), status: strOrNull(state.job_status) || 'unfinished' };
    }
    if (typeof state.unfinished_job === 'object') {
      return {
        id: strOrNull(state.unfinished_job.id ?? state.unfinished_job.job_id),
        status: strOrNull(state.unfinished_job.status) || 'unfinished',
      };
    }
  }

  if (state.active_job) {
    if (typeof state.active_job === 'string' && state.active_job.trim()) {
      const st = strOrNull(state.job_status) || 'active';
      if (!TERMINAL_STATUSES.has(st.toLowerCase())) {
        return { id: state.active_job.trim(), status: st };
      }
    } else if (typeof state.active_job === 'object') {
      const st = strOrNull(state.active_job.status) || 'active';
      if (!TERMINAL_STATUSES.has(st.toLowerCase())) {
        return {
          id: strOrNull(state.active_job.id ?? state.active_job.job_id),
          status: st,
        };
      }
    }
  }

  const topJobId = strOrNull(state.job_id);
  const topJobStatus = strOrNull(state.job_status);
  if (topJobId && topJobStatus && !TERMINAL_STATUSES.has(topJobStatus.toLowerCase())) {
    return { id: topJobId, status: topJobStatus };
  }

  if (Array.isArray(state.jobs)) {
    for (const job of state.jobs) {
      if (!job || typeof job !== 'object') continue;
      const st = strOrNull(job.status);
      if (st && !TERMINAL_STATUSES.has(st.toLowerCase())) {
        return {
          id: strOrNull(job.id ?? job.job_id),
          status: st,
        };
      }
    }
  }

  return null;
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

  if (!statePresent || !state || typeof state !== 'object') {
    const payload = {
      signal: 'OK',
      signals: ['OK'],
      state_present: false,
      state_path: displayPath,
      current_project: currentProject,
      expected_project: null,
      job_id: null,
      job_status: null,
    };
    say('OK');
    out(payload);
    return 0;
  }

  const expectedProject = strOrNull(state.active_project ?? state.project);
  const pendingProject = strOrNull(state.pending_project);
  const triggers = [];

  const switched =
    state.project_switch === true ||
    state.switched === true ||
    (currentProject !== null && expectedProject !== null && currentProject !== expectedProject) ||
    (pendingProject !== null && expectedProject !== null && pendingProject !== expectedProject);

  if (switched) triggers.push('PROJECT_SWITCH');

  const unfinished = findUnfinishedJob(state);
  if (unfinished) triggers.push('UNFINISHED_JOB');

  const signal = triggers.length ? triggers[0] : 'OK';
  const payload = {
    signal,
    signals: triggers.length ? triggers : ['OK'],
    state_present: true,
    state_path: displayPath,
    current_project: currentProject,
    expected_project: expectedProject,
    job_id: unfinished ? unfinished.id : strOrNull(state.job_id),
    job_status: unfinished ? unfinished.status : strOrNull(state.job_status),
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

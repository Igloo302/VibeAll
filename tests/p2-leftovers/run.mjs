#!/usr/bin/env node
// Acceptance fixtures for the two remaining P2s.
//   P2-1 static-scan: a blank line inside a wrapped rule is a paragraph break,
//         not a rule end, so a marker on the next paragraph classifies the rule.
//   P2-2 session-check: an unfinished_job object with no own status inherits
//         top-level job_status, so a terminal status closes the job.
// Zero dependencies, Node 20+. Exit 0 all pass / 1 any failure.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const node = process.execPath;

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log(`PASS ${name}`);
  else { failures++; console.error(`FAIL ${name}: ${detail}`); }
}
async function json(args) {
  const { stdout } = await run(node, args, { cwd: repo });
  return JSON.parse(stdout);
}

const scan = await json([
  path.join(repo, 'worker-vibe/scripts/static-scan.mjs'),
  '--file', path.join(here, 'fixtures/static-scan-blankline.md'),
  '--core-tokens', '4000',
]);
check('static-scan: rules=2', scan.rules === 2, JSON.stringify(scan));
check('static-scan: evidenced=1', scan.evidenced_rules === 1, JSON.stringify(scan));
check('static-scan: provisional=1', scan.provisional_rules === 1, JSON.stringify(scan));
check('static-scan: ok, zero violations', scan.ok === true && scan.violations.length === 0, JSON.stringify(scan));

const sess = await json([
  path.join(repo, 'router/scripts/session-check.mjs'),
  '--root', path.join(here, 'fixtures/session-check'),
]);
check('session-check: signal OK', sess.signal === 'OK' && sess.signals[0] === 'OK', JSON.stringify(sess));
check('session-check: job_status done', sess.job_status === 'done', JSON.stringify(sess));

console.log(failures ? `\n${failures} check(s) failed` : '\nAll acceptance checks passed');
process.exit(failures ? 1 : 0);

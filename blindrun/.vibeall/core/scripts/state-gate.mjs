#!/usr/bin/env node
// VibeAll blindrun · state-gate.mjs
// Four-state gate: statically scan a UI file for Loading / Empty / Error / long-text
// truncation coverage, and check whether the ?vibe_state= debug switch is wired.
// Non-UI files degrade to a boundary-input self-check list. Zero dependencies, Node 20+.
//
// Usage: node .vibeall/core/scripts/state-gate.mjs --files src/List.tsx
// Exit codes: 0 pass / 1 missing states or debug switch / 2 script error

import { promises as fs } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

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

const UI_EXT = new Set(['.jsx', '.tsx', '.vue', '.svelte']);
const JOINT_EXT = new Set(['.js', '.mjs', '.ts']);

function looksLikeUi(rel, content) {
  const ext = path.extname(rel).toLowerCase();
  if (UI_EXT.has(ext)) return true;
  if (JOINT_EXT.has(ext)) {
    return /className\s*=|React\.|useState|useEffect|return\s*\(\s*<|<[A-Z][A-Za-z0-9]*[\s/>]/.test(content);
  }
  return false;
}

const STATE_RULES = {
  loading: [
    { re: /\b(is)?loading\b/i, label: 'loading flag' },
    { re: /\bskeleton\b/i, label: 'skeleton' },
    { re: /\bspinner\b/i, label: 'spinner' },
    { re: /loading|please wait/i, label: 'loading copy' },
  ],
  empty: [
    { re: /\b(is)?empty\b/i, label: 'empty flag' },
    { re: /\bno[_-]?data\b/i, label: 'no-data' },
    { re: /no (data|results|items)|nothing here|empty state/i, label: 'empty copy' },
    { re: /EmptyState|EmptyPlaceholder|placeholder/i, label: 'empty-state component' },
  ],
  error: [
    { re: /\b(is)?error\b/i, label: 'error flag' },
    { re: /\bcatch\b/, label: 'catch branch' },
    { re: /failed|error|retry|something went wrong/i, label: 'error/retry copy' },
    { re: /ErrorState|ErrorBoundary/, label: 'error component' },
  ],
  truncation: [
    { re: /\btruncate\b/i, label: 'truncate' },
    { re: /\bline[-_]?clamp\b/i, label: 'line-clamp' },
    { re: /text-overflow|overflow[^;\n]*ellipsis/i, label: 'ellipsis' },
    { re: /\.slice\(\s*0\s*,/, label: 'slice truncation' },
    { re: /max[-_]?length|maxLength/i, label: 'maxLength' },
  ],
};

function findEvidence(lines, rules) {
  for (let i = 0; i < lines.length; i++) {
    for (const r of rules) {
      if (r.re.test(lines[i])) return { line: i + 1, hit: r.label, snippet: lines[i].trim().slice(0, 100) };
    }
  }
  return null;
}

const BOUNDARY_CHECKLIST = [
  'empty string / null / undefined input is handled',
  'very long input (>10k chars) is truncated or paginated',
  'special characters / newlines / emoji do not break rendering',
  'array empty / length 1 / very large (10k+)',
  'network timeout / non-200 response / missing response fields',
  'duplicate concurrent submits / rapid double-clicks',
];

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    say('Usage: state-gate.mjs --files src/Comp.tsx');
    out({ usage: 'state-gate.mjs --files <csv>' });
    return 0;
  }
  const files = (args.files || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!files.length) {
    say('Missing --files.');
    out({ error: 'missing --files' });
    return 2;
  }

  const results = [];
  const nonUi = [];
  let anyMissing = false;

  for (const rel of files) {
    let content;
    try {
      content = await fs.readFile(path.resolve(ROOT, rel), 'utf8');
    } catch {
      say(`Failed to read: ${rel}`);
      results.push({ file: rel, is_ui: false, error: 'read failed' });
      continue;
    }
    if (!looksLikeUi(rel, content)) {
      nonUi.push(rel);
      continue;
    }
    const lines = content.split(/\r?\n/);
    const states = {};
    const missing = [];
    for (const [key, rules] of Object.entries(STATE_RULES)) {
      const ev = findEvidence(lines, rules);
      states[key] = ev ? { present: true, ...ev } : { present: false };
      if (!ev) missing.push(key);
    }
    const vibeSwitch =
      /vibe_state/.test(content) || /['"]vibe_state['"]/.test(content) || /get\(['"]vibe_state['"]\)/.test(content);

    if (missing.length) anyMissing = true;
    if (!vibeSwitch) anyMissing = true;

    say(`${rel}: missing [${missing.join(', ') || 'none'}]${vibeSwitch ? '' : ', no ?vibe_state= debug switch'}`);
    results.push({ file: rel, is_ui: true, states, missing, vibe_state_switch: vibeSwitch });
  }

  out({
    ui_files: results,
    non_ui_files: nonUi,
    boundary_checklist: BOUNDARY_CHECKLIST,
    all_covered: !anyMissing,
  });
  return anyMissing ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    say(`state-gate internal error: ${e && e.stack ? e.stack : e}`);
    out({ error: String(e && e.message ? e.message : e) });
    process.exit(2);
  });

#!/usr/bin/env node
// context-lint.mjs — length caps for context/ files
// Usage: node context-lint.mjs [--dir context]
// Exit 0 pass / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const di = args.indexOf('--dir');
const dir = di >= 0 ? args[di + 1] : 'context';
const caps = { 'product-bible.md': 150, 'roadmap-now.md': 120, 'decisions.md': 300 };
const errors = [];
try {
  const st = await fs.stat(dir);
  if (!st.isDirectory()) errors.push(`--dir is not a directory: ${dir}`);
} catch {
  errors.push(`context directory not found: ${dir}`);
}
if (errors.length) {
  console.log(JSON.stringify({ ok: false, checked: {}, violations: [], errors }, null, 2));
  process.exit(2);
}

const violations = [];
const checked = {};
for (const [name, cap] of Object.entries(caps)) {
  const filePath = path.join(dir, name);
  let text;
  try {
    text = await fs.readFile(filePath, 'utf8');
  } catch (err) {
    errors.push(`missing or unreadable: ${filePath} (${err && err.code ? err.code : 'read failed'})`);
    checked[name] = null;
    continue;
  }
  const lines = text.split('\n').length;
  checked[name] = lines;
  if (lines > cap) violations.push(`${name} has ${lines} lines, cap is ${cap}; archive history`);
}
const ok = errors.length === 0 && violations.length === 0;
console.log(JSON.stringify({ ok, checked, violations, errors }, null, 2));
process.exit(errors.length ? 2 : violations.length ? 1 : 0);

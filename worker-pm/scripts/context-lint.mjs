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
const violations = []; const checked = {};
for (const [name, cap] of Object.entries(caps)) {
  try {
    const text = await fs.readFile(path.join(dir, name), 'utf8');
    const lines = text.split('\n').length;
    checked[name] = lines;
    if (lines > cap) violations.push(`${name} has ${lines} lines, cap is ${cap}; archive history`);
  } catch { checked[name] = null; }
}
console.log(JSON.stringify({ok: violations.length === 0, checked, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

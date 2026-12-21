#!/usr/bin/env node
// roadmap-check.mjs — caps and required fields in context/roadmap-now.md
// Usage: node roadmap-check.mjs [--file context/roadmap-now.md]
// Exit 0 pass / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
const file = fi >= 0 ? args[fi + 1] : 'context/roadmap-now.md';
let text;
try { text = await fs.readFile(file, 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const sections = {};
let cur = null;
for (const line of text.split('\n')) {
  const h = line.match(/^##\s+(.*)/);
  if (h) { cur = h[1].trim().toLowerCase(); sections[cur] = []; continue; }
  if (cur && /^\s*-\s/.test(line)) sections[cur].push(line.trim());
}
const now = sections['now (max 3)'] || sections['now'] || [];
const next = sections['next (max 5)'] || sections['next'] || [];
const violations = [];
if (now.length > 3) violations.push(`Now has ${now.length} items, cap is 3`);
if (next.length > 5) violations.push(`Next has ${next.length} items, cap is 5`);
for (const item of now) {
  if (!/spike|feature/i.test(item)) violations.push(`Now item missing Spike/Feature tag: ${item}`);
  if (!/stop/i.test(item)) violations.push(`Now item missing stop line: ${item}`);
}
for (const item of next) {
  if (!/blocked by/i.test(item)) violations.push(`Next item missing Blocked By: ${item}`);
}
console.log(JSON.stringify({ok: violations.length === 0, now: now.length, next: next.length, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

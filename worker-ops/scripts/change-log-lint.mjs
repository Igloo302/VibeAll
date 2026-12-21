#!/usr/bin/env node
// change-log-lint.mjs — change entries carry required fields
// Usage: node change-log-lint.mjs --file changes.md
// Entry format: ## YYYY-MM-DD <target> then lines with backup/rollback/verify
// Exit 0 clean / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const entries = text.split(/^## /m).slice(1);
const violations = [];
for (const e of entries) {
  const title = e.split('\n')[0].trim();
  for (const field of ['backup','rollback','verify']) {
    if (!new RegExp(field,'i').test(e)) violations.push(`${title}: missing ${field}`);
  }
}
console.log(JSON.stringify({ok: violations.length===0, entries: entries.length, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

#!/usr/bin/env node
// published-check.mjs — published index completeness
// Index: markdown table or list lines containing date + title.
// Usage: node published-check.mjs --file index.md
// Exit 0 complete / 1 gaps / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const rows = text.split('\n').filter(l => /^\s*[-|]/.test(l) && /\d{4}-\d{2}-\d{2}/.test(l));
const violations = [];
for (const r of rows) {
  if (!/https?:\/\//.test(r) && !/\[\[/.test(r)) violations.push(`no link: ${r.trim().slice(0,60)}`);
}
console.log(JSON.stringify({ok: violations.length===0, rows: rows.length, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

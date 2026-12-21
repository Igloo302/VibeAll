#!/usr/bin/env node
// backup-check.mjs — backup freshness from a JSON manifest
// Manifest: [{name, last_backup: ISO, last_restore_test: ISO|null, max_age_days}]
// Usage: node backup-check.mjs --file backups.json
// Exit 0 fresh / 1 stale or untested / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let items;
try { items = JSON.parse(await fs.readFile(args[fi+1], 'utf8')); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const now = Date.now(); const violations = [];
for (const it of items) {
  const age = (now - Date.parse(it.last_backup)) / 86400000;
  if (!(age <= (it.max_age_days ?? 7))) violations.push(`${it.name}: backup ${age.toFixed(1)}d old`);
  if (!it.last_restore_test) violations.push(`${it.name}: never restore-tested`);
}
console.log(JSON.stringify({ok: violations.length===0, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

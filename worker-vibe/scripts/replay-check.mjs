#!/usr/bin/env node
// replay-check.mjs — held-out incident replay verdict
// Input JSON: [{id, with_skill: "pass"|"fail", without_skill: "pass"|"fail"}]
// Pass rule: with_skill passes every case without_skill failed,
// and regresses on none it passed. Sham arm optional field.
// Usage: node replay-check.mjs --file replay.json
// Exit 0 ship / 1 hold / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let rows;
try { rows = JSON.parse(await fs.readFile(args[fi+1], 'utf8')); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const gained = rows.filter(r => r.without_skill === 'fail' && r.with_skill === 'pass').map(r=>r.id);
const regressed = rows.filter(r => r.without_skill === 'pass' && r.with_skill === 'fail').map(r=>r.id);
const ok = gained.length > 0 && regressed.length === 0;
console.log(JSON.stringify({ok, gained, regressed, cases: rows.length}, null, 2));
process.exit(ok ? 0 : 1);

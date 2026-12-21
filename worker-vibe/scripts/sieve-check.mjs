#!/usr/bin/env node
// sieve-check.mjs — six-question admission record completeness
// Usage: node sieve-check.mjs --file candidate.md
// Exit 0 complete / 1 gaps / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const need = ['long-running','trigger','input','gate','output','upgrade','script'];
const low = text.toLowerCase();
const missing = need.filter(k => !low.includes(k));
console.log(JSON.stringify({ok: missing.length===0, missing}, null, 2));
process.exit(missing.length ? 1 : 0);

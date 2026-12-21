#!/usr/bin/env node
// state-coverage.mjs — four-state presence in a screen spec file
// Usage: node state-coverage.mjs --file spec.md
// Exit 0 all present / 1 missing / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const states = ['loading','empty','error','boundary'];
const missing = states.filter(s => !new RegExp(s,'i').test(text));
console.log(JSON.stringify({ok: missing.length===0, missing}, null, 2));
process.exit(missing.length ? 1 : 0);

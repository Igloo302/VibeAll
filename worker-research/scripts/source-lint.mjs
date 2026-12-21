#!/usr/bin/env node
// source-lint.mjs — citations and dates present in a research report
// Usage: node source-lint.mjs --file report.md
// Exit 0 clean / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const violations = [];
const links = (text.match(/https?:\/\//g) || []).length;
if (links === 0) violations.push('no source links');
if (!/20\d{2}-\d{2}-\d{2}/.test(text)) violations.push('no source dates recorded');
const pct = [...text.matchAll(/(\d+(\.\d+)?%)/g)].length;
if (pct > 0 && links === 0) violations.push(`${pct} percentages without sources`);
console.log(JSON.stringify({ok: violations.length===0, links, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

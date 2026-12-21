#!/usr/bin/env node
// post-lint.mjs — title/body caps for a draft file
// Draft format: first line = title, rest = body. Caps via flags.
// Usage: node post-lint.mjs --file draft.md [--title-max 20] [--body-max 1000]
// Exit 0 clean / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
const num = (flag, dflt) => { const i = args.indexOf(flag); return i >= 0 ? Number(args[i+1]) : dflt; };
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const lines = text.trim().split('\n');
const title = (lines[0] || '').replace(/^#+\s*/, '').trim();
const body = lines.slice(1).join('\n').trim();
const violations = [];
const tMax = num('--title-max', 20), bMax = num('--body-max', 1000);
if ([...title].length > tMax) violations.push(`title ${[...title].length} chars, cap ${tMax}`);
if ([...body].length > bMax) violations.push(`body ${[...body].length} chars, cap ${bMax}`);
console.log(JSON.stringify({ok: violations.length===0, title_chars:[...title].length, body_chars:[...body].length, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

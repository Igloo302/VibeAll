#!/usr/bin/env node
// copy-lint.mjs — jargon compounds and overlong lines in user copy
// Usage: node copy-lint.mjs --file copy.md [--max-line 60]
// Exit 0 clean / 1 hits / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
const mi = args.indexOf('--max-line');
const maxLine = mi >= 0 ? Number(args[mi+1]) : 60;
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const jargon = ['赋能','抓手','闭环','链路','沉淀','对齐颗粒度','组合拳','心智','触达','转化漏斗'];
const hits = [];
text.split('\n').forEach((line, i) => {
  for (const j of jargon) if (line.includes(j)) hits.push({line:i+1, type:'jargon', term:j});
  if (line.trim().length > maxLine && !line.trim().startsWith('#')) hits.push({line:i+1, type:'long-line', length:line.trim().length});
});
console.log(JSON.stringify({ok: hits.length===0, hits}, null, 2));
process.exit(hits.length ? 1 : 0);

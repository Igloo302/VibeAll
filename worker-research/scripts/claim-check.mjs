#!/usr/bin/env node
// claim-check.mjs — absolute claims without source markers
// Usage: node claim-check.mjs --file report.md
// Exit 0 clean / 1 hits / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let text;
try { text = await fs.readFile(args[fi+1], 'utf8'); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const absolutes = ['always','never','all users','everyone','guaranteed','proven','best in class'];
const hits = [];
text.split('\n').forEach((line, i) => {
  const low = line.toLowerCase();
  for (const a of absolutes) {
    if (low.includes(a) && !/https?:\/\//.test(line)) hits.push({line:i+1, term:a});
  }
});
console.log(JSON.stringify({ok: hits.length===0, hits}, null, 2));
process.exit(hits.length ? 1 : 0);

#!/usr/bin/env node
// disk-check.mjs — free-space gate before upgrades, pulls, restores
// Manifest: [{mount, free_gb, min_free_gb}]
// Usage: node disk-check.mjs --file mounts.json
// Exit 0 enough space / 1 below minimum / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let items;
try { items = JSON.parse(await fs.readFile(args[fi+1], 'utf8')); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const violations = [];
for (const it of items) {
  const min = it.min_free_gb ?? 5;
  if (!(it.free_gb >= min)) violations.push(`${it.mount}: ${it.free_gb}GB free, need ${min}GB`);
}
console.log(JSON.stringify({ok: violations.length===0, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

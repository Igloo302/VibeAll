#!/usr/bin/env node
// gotcha-check.mjs - validate gotcha records, list active rules
// Usage: node gotcha-check.mjs --dir gotchas
import { promises as fs } from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const di = args.indexOf('--dir');
const dir = di >= 0 ? args[di+1] : 'gotchas';
const files = (await fs.readdir(dir)).filter(f => f.endsWith('.json'));
const violations = []; let active = 0;
for (const f of files) {
  let g;
  try { g = JSON.parse(await fs.readFile(path.join(dir,f),'utf8')); }
  catch { violations.push(f+': invalid JSON'); continue; }
  for (const k of ['id','date','domain','scene','root_cause','rule','evidence','status','replay'])
    if (!g[k]) violations.push(f+': missing '+k);
  if (g.status === 'active') active++;
}
console.log(JSON.stringify({ok: violations.length===0, total: files.length, active, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

#!/usr/bin/env node
// brief-check.mjs — Brief v2 envelope validation (zero LLM)
// Usage: node brief-check.mjs --file brief.json
// Exit 0 valid / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
let b;
try { b = JSON.parse(await fs.readFile(args[fi+1], 'utf8')); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const violations = [];
for (const f of ['unit_id','domain','unit_type','risk_tier','goal','done_when','gate_plan','budget','return_contract'])
  if (b[f] === undefined) violations.push(`missing ${f}`);
if (b.risk_tier && !['T1','T2','T3'].includes(b.risk_tier)) violations.push('risk_tier must be T1|T2|T3');
if (b.domain_ext && Object.keys(b.domain_ext).length > 4) violations.push('domain_ext over 4 fields');
if (b.budget && !(b.budget.max_attempts >= 1)) violations.push('budget.max_attempts required');
if (Array.isArray(b.done_when) && b.done_when.length === 0) violations.push('done_when empty');
if (b.risk_tier === 'T3' && Array.isArray(b.gate_plan) && !b.gate_plan.some(g => String(g).startsWith('human')))
  violations.push('T3 requires a human gate in gate_plan');
console.log(JSON.stringify({ok: violations.length===0, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

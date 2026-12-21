#!/usr/bin/env node
// trigger-probe.mjs — L1 trigger test scaffold (record + verdict)
// The host agent runs each query; this script records outcomes and
// judges. Input JSON: [{query, expect: "trigger"|"skip", got: bool}]
// Usage: node trigger-probe.mjs --file results.json [--min-rate 0.5]
// Exit 0 pass / 1 below rate / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
const args = process.argv.slice(2);
const fi = args.indexOf('--file');
if (fi < 0) { console.log(JSON.stringify({ok:false,error:'--file required'})); process.exit(2); }
const mi = args.indexOf('--min-rate');
const minRate = mi >= 0 ? Number(args[mi+1]) : 0.5;
let rows;
try { rows = JSON.parse(await fs.readFile(args[fi+1], 'utf8')); }
catch (e) { console.log(JSON.stringify({ok:false,error:String(e)})); process.exit(2); }
const pos = rows.filter(r => r.expect === 'trigger');
const neg = rows.filter(r => r.expect === 'skip');
const hit = pos.filter(r => r.got).length;
const falseFire = neg.filter(r => r.got).length;
const rate = pos.length ? hit / pos.length : 0;
const ok = rate >= minRate && falseFire === 0;
console.log(JSON.stringify({ok, trigger_rate: rate, positives: pos.length, negatives: neg.length, false_fires: falseFire}, null, 2));
process.exit(ok ? 0 : 1);

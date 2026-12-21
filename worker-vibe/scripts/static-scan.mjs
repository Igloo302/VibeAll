#!/usr/bin/env node
// static-scan.mjs — L0 zero-LLM quality gate for a skill directory
// Usage: node static-scan.mjs --dir path/to/skill [--core-tokens 600]
// Checks: core token budget (chars/4 estimate), vague words,
// evidence: pointers on rules, referenced paths exist.
// Exit 0 clean / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const di = args.indexOf('--dir');
if (di < 0) { console.log(JSON.stringify({ok:false,error:'--dir required'})); process.exit(2); }
const dir = args[di+1];
const ti = args.indexOf('--core-tokens');
const budget = ti >= 0 ? Number(args[ti+1]) : 600;
let core;
try { core = await fs.readFile(path.join(dir,'SKILL.md'),'utf8'); }
catch { console.log(JSON.stringify({ok:false,error:'SKILL.md missing'})); process.exit(2); }
const violations = [];
const body = core.replace(/^---[\s\S]*?---/,'');
const tokens = Math.ceil(body.length / 4);
if (tokens > budget) violations.push(`core ~${tokens} tokens, budget ${budget}`);
const vague = ['consider ','flexible','as appropriate','建议','可以考虑','根据情况','灵活把握','视情况'];
for (const v of vague) if (body.toLowerCase().includes(v)) violations.push(`vague word: ${v.trim()}`);
const rules = body.split('\n').filter(l => /^\d+\. \*\*/.test(l) || /^- \*\*/.test(l));
const withEvidence = rules.filter(l => /evidence:/i.test(l)).length;
if (rules.length > 0 && withEvidence === 0) violations.push(`${rules.length} rules, none carries evidence:`);
for (const m of body.matchAll(/`((?:references|scripts|commands)\/[^`]+)`/g)) {
  try { await fs.access(path.join(dir, m[1])); }
  catch { violations.push(`referenced path missing: ${m[1]}`); }
}
console.log(JSON.stringify({ok: violations.length===0, core_tokens_est: tokens, rules: rules.length, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

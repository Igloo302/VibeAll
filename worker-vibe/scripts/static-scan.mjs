#!/usr/bin/env node
// static-scan.mjs — L0 zero-LLM quality gate for a skill directory or doc
// Usage: node static-scan.mjs --dir path/to/skill [--core-tokens 600]
//        node static-scan.mjs --file docs/design-bar.md [--core-tokens 4000]
// Checks: core token budget (chars/4 estimate), vague words,
// two-tier evidence (gotcha id links vs [provisional] markers),
// referenced paths exist.
// Exit 0 clean / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const di = args.indexOf('--dir');
const fi = args.indexOf('--file');
if (di < 0 && fi < 0) { console.log(JSON.stringify({ok:false,error:'--dir or --file required'})); process.exit(2); }
const dir = di >= 0 ? args[di+1] : path.dirname(path.resolve(args[fi+1]));
const file = fi >= 0 ? path.resolve(args[fi+1]) : path.join(args[di+1],'SKILL.md');
const ti = args.indexOf('--core-tokens');
const budget = ti >= 0 ? Number(args[ti+1]) : 600;
let core;
try { core = await fs.readFile(file,'utf8'); }
catch { console.log(JSON.stringify({ok:false,error:'SKILL.md or --file missing'})); process.exit(2); }
const violations = [];
const body = core.replace(/^---[\s\S]*?---/,'');
const tokens = Math.ceil(body.length / 4);
if (tokens > budget) violations.push(`core ~${tokens} tokens, budget ${budget}`);
const vague = ['consider ','flexible','as appropriate','建议','可以考虑','根据情况','灵活把握','视情况'];
for (const v of vague) if (body.toLowerCase().includes(v)) violations.push(`vague word: ${v.trim()}`);
// Two tiers: evidenced rules link a gotcha id (or an evidence: pointer),
// the rest must be explicitly marked [provisional].
const EVIDENCE_RE = /gotchas\/[A-Za-z0-9._-]+\.json|\bgotcha:[A-Za-z0-9._-]+|\bevidence:\s*\S+/i;
const PROVISIONAL_RE = /\[provisional\]/i;
// A rule's marker and its evidence/[provisional] marker can sit on different
// physical lines: prose rules wrap. Group a marker line with its continuation
// lines so classification sees the whole rule instead of only its first line.
const RULE_START_RE = /^(?:\d+\. \*\*|- \*\*)/;
// Wrapped rules continue with prose lines. A sibling bullet, heading, table
// row, blockquote or code fence starts new content and ends the current rule.
// A blank line is a paragraph break inside a wrapped rule, not a rule end:
// the evidence/[provisional] marker may sit on the next paragraph's line.
const NEW_BLOCK_RE = /^[ \t]*(?:#{1,6}[ \t]|[-*+][ \t]|\d+[.)][ \t]|\||>|```)/;
const rules = [];
let currentRule = null;
for (const line of body.split('\n')) {
  if (RULE_START_RE.test(line)) {
    if (currentRule) rules.push(currentRule);
    currentRule = line;
  } else if (currentRule && !line.trim()) {
    continue;
  } else if (currentRule && !NEW_BLOCK_RE.test(line)) {
    currentRule += '\n' + line;
  } else if (currentRule) {
    rules.push(currentRule);
    currentRule = null;
  }
}
if (currentRule) rules.push(currentRule);
const provisionalRules = rules.filter(l => PROVISIONAL_RE.test(l));
const evidencedRules = rules.filter(l => !PROVISIONAL_RE.test(l) && EVIDENCE_RE.test(l));
const unclassified = rules.filter(l => !PROVISIONAL_RE.test(l) && !EVIDENCE_RE.test(l));
if (unclassified.length) violations.push(`${unclassified.length} rule(s) without gotcha link or [provisional] marker`);
for (const m of body.matchAll(/`((?:references|scripts|commands)\/[^`]+)`/g)) {
  try { await fs.access(path.join(dir, m[1])); }
  catch { violations.push(`referenced path missing: ${m[1]}`); }
}
console.log(JSON.stringify({
  ok: violations.length===0,
  core_tokens_est: tokens,
  rules: rules.length,
  evidenced_rules: evidencedRules.length,
  provisional_rules: provisionalRules.length,
  violations,
}, null, 2));
process.exit(violations.length ? 1 : 0);

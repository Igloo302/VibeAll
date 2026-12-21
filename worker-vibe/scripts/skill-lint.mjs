#!/usr/bin/env node
// skill-lint.mjs — structural quality of a skill directory
// Usage: node skill-lint.mjs --dir path/to/skill [--core-max 150]
// Exit 0 clean / 1 violations / 2 error. JSON on stdout.
import { promises as fs } from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const di = args.indexOf('--dir');
if (di < 0) { console.log(JSON.stringify({ok:false,error:'--dir required'})); process.exit(2); }
const dir = args[di+1];
const mi = args.indexOf('--core-max');
const coreMax = mi >= 0 ? Number(args[mi+1]) : 150;
const violations = [];
let core;
try { core = await fs.readFile(path.join(dir,'SKILL.md'),'utf8'); }
catch { console.log(JSON.stringify({ok:false,error:'SKILL.md missing'})); process.exit(2); }
const lines = core.split('\n').length;
if (lines > coreMax) violations.push(`core ${lines} lines, budget ${coreMax}`);
if (!/^---\nname:/m.test(core)) violations.push('frontmatter name missing');
if (!/description:/.test(core)) violations.push('frontmatter description missing');
let scripts = [];
try { scripts = (await fs.readdir(path.join(dir,'scripts'))).filter(f=>f.endsWith('.mjs')); } catch {}
if (scripts.length === 0) violations.push('no deterministic script anchor');
console.log(JSON.stringify({ok: violations.length===0, core_lines: lines, scripts: scripts.length, violations}, null, 2));
process.exit(violations.length ? 1 : 0);

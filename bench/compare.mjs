#!/usr/bin/env node
import fs from 'node:fs';
import { METRICS, fmt } from './lib/report.mjs';

const [basePath, headPath, outPath] = process.argv.slice(2);
if (!basePath || !headPath) {
  console.error('Usage: npm run bench:compare -- <base.json> <head.json> [out.md]');
  process.exit(1);
}
const base = JSON.parse(fs.readFileSync(basePath, 'utf8'));
const head = JSON.parse(fs.readFileSync(headPath, 'utf8'));

const lines = [`# ${head.meta.label} vs ${base.meta.label}`, ''];
lines.push(`- Base: ${base.meta.url} (${base.meta.mode}, ${base.meta.date})`);
lines.push(`- Head: ${head.meta.url} (${head.meta.mode}, ${head.meta.date})`);
lines.push('- Values are medians. Change is (head − base) / base; negative means smaller (better, except the score).', '');

for (const p of Object.keys(head.profiles).filter((x) => base.profiles[x])) {
  lines.push(`## ${p}`, '', '| Metric | Base | Head | Change |', '| --- | ---: | ---: | ---: |');
  for (const m of METRICS) {
    const b = base.profiles[p].summary[m.key]?.median;
    const h = head.profiles[p].summary[m.key]?.median;
    if (b == null && h == null) continue;
    const change = b && h != null ? `${(((h - b) / b) * 100).toFixed(1)}%` : 'n/a';
    lines.push(`| ${m.unit ? `${m.label} (${m.unit})` : m.label} | ${fmt(b, m)} | ${fmt(h, m)} | ${change} |`);
  }
  lines.push('');
}
const md = lines.join('\n');
if (outPath) fs.writeFileSync(outPath, md);
console.log(md);

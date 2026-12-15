#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdown, summarize } from './lib/report.mjs';

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
if (outIdx === -1 || args.length < 4) {
  console.error('Usage: npm run bench:merge -- <a.json> <b.json> [...] --out <dir/label>');
  process.exit(1);
}
const outBase = args[outIdx + 1];
const inputs = args.filter((_, i) => i !== outIdx && i !== outIdx + 1).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const urls = new Set(inputs.map((r) => r.meta.url));
if (urls.size > 1) throw new Error(`Refusing to merge results for different URLs: ${[...urls].join(', ')}`);

const merged = {
  meta: {
    ...inputs[0].meta,
    label: path.basename(outBase),
    date: inputs.map((r) => r.meta.date).sort()[0],
    mergedFrom: inputs.map((r) => r.meta.label),
    profiles: [...new Set(inputs.flatMap((r) => r.meta.profiles))],
  },
  profiles: {},
};
for (const r of inputs) {
  for (const [name, p] of Object.entries(r.profiles)) {
    const runs = (merged.profiles[name]?.runs ?? []).concat(p.runs);
    merged.profiles[name] = { runs: runs.map((x, i) => ({ ...x, run: i + 1 })) };
  }
}
for (const p of Object.values(merged.profiles)) p.summary = summarize(p.runs);
merged.meta.runs = Math.max(...Object.values(merged.profiles).map((p) => p.runs.length));
fs.mkdirSync(path.dirname(outBase), { recursive: true });
fs.writeFileSync(`${outBase}.json`, JSON.stringify(merged, null, 2));
fs.writeFileSync(`${outBase}.md`, renderMarkdown(merged));
console.log(renderMarkdown(merged));

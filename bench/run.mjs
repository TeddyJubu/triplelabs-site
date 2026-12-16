#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { openBrowser } from './lib/browser.mjs';
import { measureLoad } from './lib/load.mjs';
import { measureRuntime } from './lib/runtime.mjs';
import { profiles as PROFILES } from './lib/profiles.mjs';
import { renderMarkdown, summarize } from './lib/report.mjs';

const { values: args } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:4173/' },
    mode: { type: 'string', default: 'local' },
    throttling: { type: 'string', default: 'simulate' },
    runs: { type: 'string', default: '5' },
    profiles: { type: 'string', default: 'mobile,desktop' },
    label: { type: 'string' },
    out: { type: 'string', default: 'bench/results' },
    'skip-load': { type: 'boolean', default: false },
    'skip-runtime': { type: 'boolean', default: false },
    'rest-seconds': { type: 'string', default: '10' },
    'scroll-speed': { type: 'string', default: '1000' },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

if (args.help) {
  console.log(`Usage: npm run bench -- [--url URL] [--mode local|browserbase] [--throttling simulate|devtools] [--runs 5]
  [--profiles mobile,desktop] [--label name] [--out bench/results]
  [--skip-load] [--skip-runtime] [--rest-seconds 10] [--scroll-speed 1000]`);
  process.exit(0);
}

const runs = Number(args.runs);
const profileNames = args.profiles.split(',').map((s) => s.trim()).filter(Boolean);
for (const p of profileNames) if (!PROFILES[p]) throw new Error(`Unknown profile ${p}`);
if (!['local', 'browserbase'].includes(args.mode)) throw new Error(`Unknown mode ${args.mode}`);
if (!['simulate', 'devtools'].includes(args.throttling)) throw new Error(`Unknown throttling ${args.throttling}`);
const label = args.label ?? `${new URL(args.url).host}-${args.mode}`;

async function servedAssets(url) {
  try {
    const html = await (await fetch(url, { cache: 'no-store' })).text();
    return [...new Set([...html.matchAll(/\/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]))].sort();
  } catch {
    return [];
  }
}

const log = (...m) => console.error(`[bench ${new Date().toISOString().slice(11, 19)}]`, ...m);

async function oneRun(profile, run) {
  const record = { run };
  const handle = await openBrowser(args.mode);
  record.browser = handle.info;
  try {
    record.browserVersion = await handle.browser.version().catch(() => null);
    if (!args['skip-load']) {
      const load = await measureLoad(handle.page, args.url, profile, args.throttling);
      record.load = load.metrics;
      record.resources = load.resources;
      record.mainThreadBreakdown = load.mainThreadBreakdown;
      record.meta = load.environment;
    }
    if (!args['skip-runtime']) {
      const runtime = await measureRuntime(handle.browser, args.url, profile, {
        restSeconds: Number(args['rest-seconds']),
        scrollSpeed: Number(args['scroll-speed']),
      });
      record.runtime = runtime.metrics;
      record.runtimeDetail = runtime.detail;
    }
  } finally {
    await handle.close();
  }
  return record;
}

const result = {
  meta: {
    label,
    url: args.url,
    mode: args.mode,
    throttling: args.throttling,
    region: args.mode === 'browserbase' ? process.env.BROWSERBASE_REGION ?? 'default (us-west-2)' : null,
    runs,
    profiles: profileNames,
    date: new Date().toISOString(),
    node: process.version,
    servedAssets: await servedAssets(args.url),
  },
  profiles: {},
};

for (const name of profileNames) {
  const profile = PROFILES[name];
  const records = [];
  for (let i = 1; i <= runs; i++) {
    log(`${name} run ${i}/${runs}`);
    try {
      const r = await oneRun(profile, i);
      records.push(r);
      result.meta.browserVersion ??= r.browserVersion;
      const l = r.load ?? {};
      const rt = r.runtime ?? {};
      log(
        `  LCP ${Math.round(l.lcp ?? NaN)} ms, TBT ${Math.round(l.tbt ?? NaN)} ms, ` +
          `rest CPU ${rt.restCpuPct?.toFixed(1) ?? 'n/a'}%, scroll CPU ${rt.scrollCpuPct?.toFixed(1) ?? 'n/a'}%`,
      );
    } catch (err) {
      log(`  run failed: ${err.message}`);
      records.push({ run: i, error: String(err.message ?? err) });
    }
  }
  result.profiles[name] = { runs: records, summary: summarize(records) };
}

fs.mkdirSync(args.out, { recursive: true });
const base = path.join(args.out, label);
fs.writeFileSync(`${base}.json`, JSON.stringify(result, null, 2));
const md = renderMarkdown(result);
fs.writeFileSync(`${base}.md`, md);
console.log(md);
log(`wrote ${base}.json and ${base}.md`);
const anyOk = Object.values(result.profiles).some((p) => p.runs.some((r) => !r.error));
process.exit(anyOk ? 0 : 1);

export const METRICS = [
  { key: 'load.score', label: 'Lighthouse perf score', unit: '', group: 'Load', better: 'higher' },
  { key: 'load.fcp', label: 'FCP', unit: 'ms', group: 'Load' },
  { key: 'load.lcp', label: 'LCP', unit: 'ms', group: 'Load' },
  { key: 'load.speedIndex', label: 'Speed Index', unit: 'ms', group: 'Load' },
  { key: 'load.tbt', label: 'TBT', unit: 'ms', group: 'Load' },
  { key: 'load.tti', label: 'TTI', unit: 'ms', group: 'Load' },
  { key: 'load.cls', label: 'CLS', unit: '', group: 'Load', digits: 3 },
  { key: 'resources.total.bytes', label: 'Transferred, total', unit: 'KB', group: 'Resources', scale: 1 / 1024 },
  { key: 'resources.script.bytes', label: 'Transferred, JS', unit: 'KB', group: 'Resources', scale: 1 / 1024 },
  { key: 'resources.stylesheet.bytes', label: 'Transferred, CSS', unit: 'KB', group: 'Resources', scale: 1 / 1024 },
  { key: 'resources.image.bytes', label: 'Transferred, images', unit: 'KB', group: 'Resources', scale: 1 / 1024 },
  { key: 'resources.font.bytes', label: 'Transferred, fonts', unit: 'KB', group: 'Resources', scale: 1 / 1024 },
  { key: 'resources.document.bytes', label: 'Transferred, HTML', unit: 'KB', group: 'Resources', scale: 1 / 1024 },
  { key: 'resources.other.bytes', label: 'Transferred, other', unit: 'KB', group: 'Resources', scale: 1 / 1024 },
  { key: 'resources.total.requests', label: 'Requests, total', unit: '', group: 'Resources' },
  { key: 'resources.script.requests', label: 'Requests, JS', unit: '', group: 'Resources' },
  { key: 'load.mainThreadMs', label: 'Main-thread work during load (LH)', unit: 'ms', group: 'Resources' },
  { key: 'load.bootupMs', label: 'JS execution time during load (LH)', unit: 'ms', group: 'Resources' },
  { key: 'load.longTasks', label: 'Long tasks during load (LH)', unit: '', group: 'Resources' },
  { key: 'runtime.loadTaskMs', label: 'Main-thread task time to settle', unit: 'ms', group: 'Runtime' },
  { key: 'runtime.loadLongTasks', label: 'Long tasks to settle', unit: '', group: 'Runtime' },
  { key: 'runtime.heapAfterLoadMB', label: 'JS heap after load (post-GC)', unit: 'MB', group: 'Runtime', digits: 1 },
  { key: 'runtime.restCpuPct', label: 'Main-thread CPU at rest (10 s, top)', unit: '%', group: 'Runtime', digits: 1 },
  { key: 'runtime.restScriptMs', label: 'Script time at rest (10 s)', unit: 'ms', group: 'Runtime' },
  { key: 'runtime.restFps', label: 'Frames drawn at rest', unit: 'fps', group: 'Runtime', digits: 1 },
  { key: 'runtime.restRafPerSec', label: 'rAF callbacks at rest', unit: '/s', group: 'Runtime', digits: 1 },
  { key: 'runtime.restLongTasks', label: 'Long tasks at rest', unit: '', group: 'Runtime' },
  { key: 'runtime.scrollCpuPct', label: 'Main-thread CPU while scrolling', unit: '%', group: 'Runtime', digits: 1 },
  { key: 'runtime.scrollScriptMs', label: 'Script time while scrolling', unit: 'ms', group: 'Runtime' },
  { key: 'runtime.scrollSeconds', label: 'Full-page scroll duration', unit: 's', group: 'Runtime', digits: 1 },
  { key: 'runtime.scrollFps', label: 'Frames drawn while scrolling', unit: 'fps', group: 'Runtime', digits: 1 },
  { key: 'runtime.scrollLongTasks', label: 'Long tasks while scrolling', unit: '', group: 'Runtime' },
  { key: 'runtime.heapAfterScrollMB', label: 'JS heap after full scroll (post-GC)', unit: 'MB', group: 'Runtime', digits: 1 },
  { key: 'runtime.totalLongTasks', label: 'Long tasks, whole session', unit: '', group: 'Runtime' },
  { key: 'runtime.sessionKB', label: 'Transferred over load + full scroll, total', unit: 'KB', group: 'Runtime' },
  { key: 'runtime.sessionJsKB', label: 'Transferred over load + full scroll, JS', unit: 'KB', group: 'Runtime' },
  { key: 'runtime.sessionImageKB', label: 'Transferred over load + full scroll, images', unit: 'KB', group: 'Runtime' },
  { key: 'runtime.sessionFontKB', label: 'Transferred over load + full scroll, fonts', unit: 'KB', group: 'Runtime' },
  { key: 'runtime.sessionRequests', label: 'Requests over load + full scroll', unit: '', group: 'Runtime' },
];

export function get(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function quantile(values, q) {
  const v = values.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const pos = (v.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return v[lo] + (v[hi] - v[lo]) * (pos - lo);
}

export function summarize(runs) {
  const ok = runs.filter((r) => !r.error);
  const out = {};
  for (const m of METRICS) {
    const values = ok.map((r) => get(r, m.key)).filter((x) => typeof x === 'number' && Number.isFinite(x));
    if (!values.length) continue;
    const scale = m.scale ?? 1;
    out[m.key] = {
      n: values.length,
      median: quantile(values, 0.5) * scale,
      p75: quantile(values, 0.75) * scale,
      min: Math.min(...values) * scale,
      max: Math.max(...values) * scale,
    };
  }
  return out;
}

export function fmt(value, m) {
  if (value == null || !Number.isFinite(value)) return 'n/a';
  const digits = m.digits ?? (Math.abs(value) < 10 && m.unit !== 'ms' && m.unit !== '' ? 1 : 0);
  return value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function unitLabel(m) {
  return m.unit ? `${m.label} (${m.unit})` : m.label;
}

export function renderMarkdown(result) {
  const { meta } = result;
  const profiles = Object.keys(result.profiles);
  const lines = [];
  lines.push(`# Benchmark: ${meta.label}`, '');
  lines.push(`- URL: ${meta.url}`);
  lines.push(`- Browser: ${meta.mode}${meta.region ? ` (${meta.region})` : ''}, ${meta.browserVersion ?? 'unknown version'}`);
  lines.push(`- Date: ${meta.date}`);
  lines.push(`- Runs per profile: ${meta.runs} (median and p75; min–max shows the spread)`);
  if (meta.servedAssets?.length) lines.push(`- Served assets: ${meta.servedAssets.join(', ')}`);
  for (const p of profiles) {
    const runs = result.profiles[p].runs;
    const failed = runs.filter((r) => r.error);
    const bi = runs.map((r) => r.meta?.benchmarkIndex).filter(Boolean);
    const biText = bi.length ? `, Lighthouse benchmarkIndex ${Math.min(...bi)}–${Math.max(...bi)}` : '';
    lines.push(`- ${p}: ${runs.length - failed.length}/${runs.length} runs succeeded${biText}`);
    for (const f of failed) lines.push(`  - run ${f.run} failed: ${f.error}`);
  }
  lines.push('');
  lines.push(`Load metrics use Lighthouse ${meta.throttling === 'devtools' ? 'DevTools (applied) throttling' : 'simulated throttling'} (mobile: Moto G Power, 4x CPU, slow 4G; desktop: 40 ms RTT, 10 Mbps, 1x CPU).` + ' Runtime metrics come from a separate cold page load with the same viewport and CPU throttle (no network throttle): CPU% is renderer main-thread busy time over wall time from CDP Performance.getMetrics (TaskDuration), so under 4x throttle it reads about 4x the unthrottled value; frames are compositor DrawFrame events from a trace; heap is JSHeapUsedSize after a forced GC.', '');
  for (const group of ['Load', 'Resources', 'Runtime']) {
    lines.push(`## ${group}`, '');
    const header = ['Metric', ...profiles.flatMap((p) => [`${p} median`, `${p} p75`, `${p} min–max`])];
    lines.push(`| ${header.join(' | ')} |`);
    lines.push(`| ${header.map((_, i) => (i === 0 ? '---' : '---:')).join(' | ')} |`);
    for (const m of METRICS.filter((x) => x.group === group)) {
      const cells = profiles.flatMap((p) => {
        const s = result.profiles[p].summary[m.key];
        if (!s) return ['n/a', 'n/a', 'n/a'];
        return [fmt(s.median, m), fmt(s.p75, m), `${fmt(s.min, m)}–${fmt(s.max, m)}`];
      });
      if (cells.every((c) => c === 'n/a')) continue;
      lines.push(`| ${unitLabel(m)} | ${cells.join(' | ')} |`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

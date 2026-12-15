const TRACE_CATEGORIES = [
  'devtools.timeline',
  'disabled-by-default-devtools.timeline.frame',
  '__metadata',
];

const LONGTASK_PROBE = `(() => {
  window.__bench = { longTasks: [] };
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__bench.longTasks.push([e.startTime, e.duration]);
    }).observe({ type: 'longtask', buffered: true });
  } catch {}
})();`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function perfMetrics(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
}

async function heap(cdp) {
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
  const m = await perfMetrics(cdp);
  return { usedMB: m.JSHeapUsedSize / 2 ** 20, totalMB: m.JSHeapTotalSize / 2 ** 20 };
}

function cpuWindow(before, after) {
  const wall = after.Timestamp - before.Timestamp;
  const d = (k) => (after[k] ?? 0) - (before[k] ?? 0);
  return {
    seconds: wall,
    cpuPct: wall > 0 ? (d('TaskDuration') / wall) * 100 : null,
    scriptMs: d('ScriptDuration') * 1000,
    layoutMs: d('LayoutDuration') * 1000,
    styleMs: d('RecalcStyleDuration') * 1000,
    taskMs: d('TaskDuration') * 1000,
  };
}

async function readTrace(page, fn) {
  let started = false;
  try {
    await page.tracing.start({ categories: TRACE_CATEGORIES });
    started = true;
  } catch {
    started = false;
  }
  const value = await fn();
  if (!started) return { value, frames: null };
  const buf = await page.tracing.stop();
  return { value, frames: countFrames(JSON.parse(Buffer.from(buf).toString('utf8'))) };
}

function countFrames(trace) {
  const events = Array.isArray(trace) ? trace : trace.traceEvents ?? [];
  let rendererPid = null;
  for (const e of events) {
    if (e.name === 'TracingStartedInBrowser' && e.args?.data?.frames?.length) {
      const main = e.args.data.frames.find((f) => !f.parent) ?? e.args.data.frames[0];
      rendererPid = main.processId;
      break;
    }
  }
  if (rendererPid == null) {
    const raf = events.find((e) => e.name === 'FireAnimationFrame');
    rendererPid = raf?.pid ?? null;
  }
  const inRenderer = (e) => rendererPid == null || e.pid === rendererPid;
  let draw = 0;
  let raf = 0;
  let mainFrames = 0;
  for (const e of events) {
    if (!inRenderer(e)) continue;
    if (e.name === 'DrawFrame' && (e.ph === 'I' || e.ph === 'i' || e.ph === 'b' || e.ph === 'X')) draw++;
    else if (e.name === 'FireAnimationFrame' && (e.ph === 'X' || e.ph === 'B')) raf++;
    else if (e.name === 'BeginMainThreadFrame') mainFrames++;
  }
  return { drawFrames: draw, rafCallbacks: raf, mainThreadFrames: mainFrames };
}

async function longTaskCount(page, fromMs, toMs) {
  return page.evaluate(
    (from, to) => window.__bench.longTasks.filter(([s]) => s >= from && s < to).length,
    fromMs,
    toMs,
  );
}

function trackTransfer(cdp) {
  const types = new Map();
  const done = [];
  cdp.on('Network.requestWillBeSent', (e) => types.set(e.requestId, e.type));
  cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type));
  cdp.on('Network.loadingFinished', (e) => done.push([e.requestId, e.encodedDataLength]));
  return {
    summary() {
      const byType = {};
      const total = { bytes: 0, requests: 0 };
      for (const [id, bytes] of done) {
        const type = String(types.get(id) ?? 'Other').toLowerCase();
        const key = type === 'xhr' || type === 'fetch' ? 'fetch' : type;
        byType[key] ??= { bytes: 0, requests: 0 };
        byType[key].bytes += bytes;
        byType[key].requests += 1;
        total.bytes += bytes;
        total.requests += 1;
      }
      return { total, byType };
    },
  };
}

const nowMs = (page) => page.evaluate(() => performance.now());

async function autoScroll(page, viewport, { speedPxPerSec, maxSeconds }) {
  const tickMs = 50;
  const minStep = Math.round((speedPxPerSec * tickMs) / 1000);
  await page.mouse.move(Math.round(viewport.width / 2), Math.round(viewport.height / 2));
  const started = Date.now();
  const startY = await page.evaluate(() => window.scrollY);
  let last = startY;
  let stuckSince = null;
  let wheelWorks = true;
  for (;;) {
    const t0 = Date.now();
    const target = startY + ((t0 - started) / 1000) * speedPxPerSec;
    const delta = Math.min(Math.max(minStep, Math.round(target - last)), minStep * 8);
    if (wheelWorks) await page.mouse.wheel({ deltaY: delta });
    else await page.evaluate((dy) => window.scrollBy({ top: dy, behavior: 'instant' }), delta);
    const { y, max } = await page.evaluate(() => ({
      y: window.scrollY,
      max: document.documentElement.scrollHeight - window.innerHeight,
    }));
    if (y >= max - 2) break;
    if (y <= last) {
      stuckSince ??= Date.now();
      if (Date.now() - stuckSince > 2000) {
        if (!wheelWorks) break;
        wheelWorks = false;
        stuckSince = null;
      }
    } else stuckSince = null;
    last = Math.max(last, y);
    if (Date.now() - started > maxSeconds * 1000) break;
    const spent = Date.now() - t0;
    if (spent < tickMs) await sleep(tickMs - spent);
  }
  const final = await page.evaluate(() => ({
    y: window.scrollY,
    height: document.documentElement.scrollHeight,
    inner: window.innerHeight,
  }));
  return {
    reachedBottom: final.y >= final.height - final.inner - 2,
    pageHeight: final.height,
    usedWheel: wheelWorks,
  };
}

export async function measureRuntime(browser, url, profile, opts) {
  const { restSeconds = 10, settleSeconds = 3, scrollSpeed = 1000, maxScrollSeconds = 90 } = opts;
  const rt = profile.runtime;
  const page = await browser.newPage();
  try {
    const cdp = await page.createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.clearBrowserCache');
    const net = trackTransfer(cdp);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: false });
    await page.setUserAgent(rt.userAgent);
    await page.setViewport(rt.viewport);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: rt.cpuThrottle });
    await page.evaluateOnNewDocument(LONGTASK_PROBE);
    await cdp.send('Performance.enable', { timeDomain: 'timeTicks' });

    const t0 = Date.now();
    await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
    const loadEventMs = Date.now() - t0;
    await page.waitForNetworkIdle({ idleTime: 1000, timeout: 30_000 }).catch(() => {});
    await sleep(settleSeconds * 1000);
    const atSettle = await perfMetrics(cdp);
    const settleAt = await nowMs(page);
    const loadLongTasks = await longTaskCount(page, 0, settleAt);
    const heapAfterLoad = await heap(cdp);

    const restStart = await nowMs(page);
    const restBefore = await perfMetrics(cdp);
    const rest = await readTrace(page, async () => {
      await sleep(restSeconds * 1000);
      return perfMetrics(cdp);
    });
    const restEnd = await nowMs(page);
    const restCpu = cpuWindow(restBefore, rest.value);
    const restLongTasks = await longTaskCount(page, restStart, restEnd);

    const scrollStart = await nowMs(page);
    const scrollBefore = await perfMetrics(cdp);
    const scroll = await readTrace(page, async () => {
      const info = await autoScroll(page, rt.viewport, { speedPxPerSec: scrollSpeed, maxSeconds: maxScrollSeconds });
      return { info, metrics: await perfMetrics(cdp) };
    });
    const scrollEnd = await nowMs(page);
    const scrollCpu = cpuWindow(scrollBefore, scroll.value.metrics);
    const scrollLongTasks = await longTaskCount(page, scrollStart, scrollEnd);
    await sleep(1000);
    const heapAfterScroll = await heap(cdp);

    const transfer = net.summary();
    const fps = (frames, seconds) => (frames && seconds > 0 ? frames.drawFrames / seconds : null);
    return {
      metrics: {
        loadEventMs,
        loadTaskMs: atSettle.TaskDuration * 1000,
        loadLongTasks,
        heapAfterLoadMB: heapAfterLoad.usedMB,
        restCpuPct: restCpu.cpuPct,
        restScriptMs: restCpu.scriptMs,
        restFps: fps(rest.frames, restCpu.seconds),
        restRafPerSec: rest.frames ? rest.frames.rafCallbacks / restCpu.seconds : null,
        restLongTasks,
        scrollCpuPct: scrollCpu.cpuPct,
        scrollScriptMs: scrollCpu.scriptMs,
        scrollSeconds: scrollCpu.seconds,
        scrollFps: fps(scroll.frames, scrollCpu.seconds),
        scrollLongTasks,
        heapAfterScrollMB: heapAfterScroll.usedMB,
        totalLongTasks: await longTaskCount(page, 0, Number.MAX_SAFE_INTEGER),
        sessionKB: transfer.total.bytes / 1024,
        sessionJsKB: (transfer.byType.script?.bytes ?? 0) / 1024,
        sessionImageKB: (transfer.byType.image?.bytes ?? 0) / 1024,
        sessionFontKB: (transfer.byType.font?.bytes ?? 0) / 1024,
        sessionRequests: transfer.total.requests,
      },
      detail: {
        rest: { ...restCpu, frames: rest.frames },
        scroll: { ...scrollCpu, frames: scroll.frames, ...scroll.value.info },
        heapAfterLoad,
        heapAfterScroll,
        domNodes: atSettle.Nodes,
        transfer,
      },
    };
  } finally {
    await page.close().catch(() => {});
  }
}

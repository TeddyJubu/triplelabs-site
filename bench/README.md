# Performance benchmark

`npm run bench` measures one URL and writes `<label>.json` and `<label>.md` (median, p75 and min–max per metric) to `bench/results/` (git-ignored). Nothing here ships to users: it is dev-only tooling.

```sh
npm run build && npx vite preview --port 4173 --strictPort &
npm run bench -- --url http://localhost:4173/ --label my-branch

# Remote Chromium on BrowserBase (needs BROWSERBASE_API_KEY and BROWSERBASE_PROJECT_ID)
npm run bench -- --url https://triplelabs.dev/ --mode browserbase --label prod

# Before/after table from two result files
npm run bench:compare -- bench/results/base.json bench/results/head.json out.md

# Combine shards run in parallel (e.g. several BrowserBase sessions) into one result
npm run bench:merge -- bench/results/m1.json bench/results/m2.json --out bench/results/prod
```

Options: `--throttling simulate|devtools` (default simulate), `--runs 5`, `--profiles mobile,desktop`, `--skip-load`, `--skip-runtime`, `--rest-seconds 10`, `--scroll-speed 1000` (px/s), `--out DIR`. `CHROME_PATH` picks the local Chrome; `BROWSERBASE_REGION` picks the BrowserBase region (default us-west-2). Each run uses a fresh browser (local) or a fresh BrowserBase session, so every load is cold.

## What each run measures

**Load (Lighthouse 13, performance category only).** FCP, LCP, Speed Index, TBT, TTI, CLS and the score, with Lighthouse simulated throttling:

- mobile: Moto G Power emulation (412×823 @1.75x), 4x CPU slowdown, slow 4G (150 ms RTT, 1.6 Mbps)
- desktop: 1350×940 @1x, 1x CPU, 40 ms RTT, 10 Mbps

`--throttling devtools` applies the same CPU and network throttling for real (Lighthouse `throttlingMethod: devtools`) instead of simulating it. Use it for FCP and LCP on this site. Lantern's simulated FCP is bimodal here, at about 0.9 s or about 2.3 s on mobile. It counts `main.js` as render-blocking whenever the module happens to finish evaluating before the first paint, and that race flips with bundle size. On Dec 16 the simulated mobile FCP read +157% for c5f4e2e vs 54fe2c2, while the applied-throttling FCP was 14% faster (3,456 → 2,963 ms).

One deviation from stock Lighthouse: `cpuQuietThresholdMs: 0` and `pauseAfterLoadMs: 5000`. The page runs WebGL and rAF loops that never let the main thread go quiet; on BrowserBase hardware stock Lighthouse waits the full 45 s and then aborts with `PAGE_HUNG`. A fixed 5 s window after load keeps the trace length the same across runs, builds and machines.

**Resources (from the same Lighthouse run).** Transferred bytes and request counts by type (`resource-summary`), main-thread work during load (`mainthread-work-breakdown`, already scaled by the CPU multiplier), JS execution time (`bootup-time`) and long tasks.

**Runtime (separate cold load, same viewport, user agent and CPU throttle, no network throttle).**

1. Load, wait for network idle, then 3 s settle. Record main-thread task time so far, long tasks so far, and the JS heap after a forced GC.
2. 10 s at rest at the top of the page: main-thread CPU %, script time, frames drawn, rAF callbacks per second, long tasks.
3. Auto-scroll to the bottom with mouse-wheel events at ~1000 px/s (falls back to `scrollBy` if wheel scrolling stalls): the same counters, plus how long the scroll took.
4. JS heap after a forced GC, the total long-task count for the session, and bytes and requests transferred over the whole session (load plus full scroll, so lazy chunks and images count). Bytes are `encodedDataLength` from CDP `Network.loadingFinished`.

How the runtime numbers are taken:

- CPU % is the renderer main thread's busy time over wall time, from CDP `Performance.getMetrics` (`TaskDuration` delta / `Timestamp` delta). Chrome's CPU throttle stretches tasks, so under the mobile 4x throttle it reads roughly 4x the unthrottled value and saturates at 100 %.
- Frames are compositor `DrawFrame` events, and rAF callbacks are `FireAnimationFrame` events, counted from a DevTools trace of the renderer process over each window. Zero means nothing animates.
- Long tasks come from an in-page `PerformanceObserver('longtask')` injected before any page script.
- Heap is `JSHeapUsedSize` after `HeapProfiler.collectGarbage`.
- GPU-process time is not measured.

## BrowserBase notes

- Sessions are created over the REST API with session recording, logging, captcha solving and ad blocking off, so nothing gets injected into the page. Lighthouse and the runtime probe then drive that session's page over CDP via `puppeteer.connect`.
- `Performance.getMetrics`, tracing, `HeapProfiler` and Lighthouse all work there. `SystemInfo.getInfo` returns no GPU info, and `chrome://` pages are blocked.
- BrowserBase VMs have 2 cores and a slow WebGL path. Every WebGL canvas frame stalls the main thread for about 1.3 s: the compositor commit waits on `GLES2::ReadPixels`. Runtime CPU, frame rate, TBT and TTI there are therefore dominated by WebGL cost, and read like a GPU-poor device. Bytes, request counts, FCP and LCP are not affected. Compare BrowserBase results only with other BrowserBase results.

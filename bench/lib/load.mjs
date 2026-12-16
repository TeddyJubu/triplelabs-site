import lighthouse from 'lighthouse';

const RESOURCE_TYPES = ['total', 'script', 'stylesheet', 'image', 'font', 'document', 'media', 'other', 'third-party'];

export async function measureLoad(page, url, profile, throttlingMethod = 'simulate') {
  const flags = { logLevel: 'error', output: 'json' };
  const config = {
    extends: 'lighthouse:default',
    settings: {
      ...profile.lighthouse,
      throttlingMethod,
      onlyCategories: ['performance'],
      disableFullPageScreenshot: true,
      cpuQuietThresholdMs: 0,
      pauseAfterLoadMs: 5000,
    },
  };
  const result = await lighthouse(url, flags, config, page);
  const lhr = result?.lhr;
  if (!lhr) throw new Error('Lighthouse returned no result');
  if (lhr.runtimeError) throw new Error(`Lighthouse runtime error: ${lhr.runtimeError.code} ${lhr.runtimeError.message}`);
  const a = lhr.audits;
  const num = (id) => (typeof a[id]?.numericValue === 'number' ? a[id].numericValue : null);

  const resources = {};
  for (const item of a['resource-summary']?.details?.items ?? []) {
    if (RESOURCE_TYPES.includes(item.resourceType)) {
      resources[item.resourceType] = { bytes: item.transferSize, requests: item.requestCount };
    }
  }

  const breakdown = {};
  for (const item of a['mainthread-work-breakdown']?.details?.items ?? []) {
    breakdown[item.group] = Math.round(item.duration);
  }

  return {
    metrics: {
      score: lhr.categories.performance?.score != null ? Math.round(lhr.categories.performance.score * 100) : null,
      fcp: num('first-contentful-paint'),
      lcp: num('largest-contentful-paint'),
      speedIndex: num('speed-index'),
      tbt: num('total-blocking-time'),
      cls: num('cumulative-layout-shift'),
      tti: num('interactive'),
      mainThreadMs: num('mainthread-work-breakdown'),
      bootupMs: num('bootup-time'),
      longTasks: a['long-tasks']?.details?.items?.length ?? null,
    },
    resources,
    mainThreadBreakdown: breakdown,
    environment: {
      lighthouseVersion: lhr.lighthouseVersion,
      userAgent: lhr.environment?.hostUserAgent,
      benchmarkIndex: lhr.environment?.benchmarkIndex ?? null,
      warnings: lhr.runWarnings ?? [],
    },
  };
}

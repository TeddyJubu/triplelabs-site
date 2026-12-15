import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const BB_API = 'https://api.browserbase.com/v1';

function findLocalChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('No Chrome found. Set CHROME_PATH to a Chrome/Chromium binary.');
  return found;
}

async function bbFetch(path, init = {}) {
  const res = await fetch(BB_API + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-BB-API-Key': process.env.BROWSERBASE_API_KEY,
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`BrowserBase ${init.method || 'GET'} ${path} failed: ${res.status} ${body.slice(0, 300)}`);
  }
  return res.json();
}

export async function openBrowser(mode) {
  if (mode === 'browserbase') {
    if (!process.env.BROWSERBASE_API_KEY || !process.env.BROWSERBASE_PROJECT_ID) {
      throw new Error('BROWSERBASE_API_KEY and BROWSERBASE_PROJECT_ID must be set for --mode browserbase');
    }
    const body = {
      projectId: process.env.BROWSERBASE_PROJECT_ID,
      timeout: 900,
      browserSettings: { recordSession: false, logSession: false, solveCaptchas: false, blockAds: false },
    };
    if (process.env.BROWSERBASE_REGION) body.region = process.env.BROWSERBASE_REGION;
    const session = await bbFetch('/sessions', { method: 'POST', body: JSON.stringify(body) });
    const browser = await puppeteer.connect({ browserWSEndpoint: session.connectUrl, protocolTimeout: 180_000 });
    const pages = await browser.pages();
    const page = pages[0] ?? (await browser.newPage());
    return {
      browser,
      page,
      info: { mode, sessionId: session.id, region: session.region ?? body.region ?? null },
      async close() {
        await browser.close().catch(() => {});
        await bbFetch(`/sessions/${session.id}`, {
          method: 'POST',
          body: JSON.stringify({ projectId: body.projectId, status: 'REQUEST_RELEASE' }),
        }).catch(() => {});
      },
    };
  }
  const browser = await puppeteer.launch({
    executablePath: findLocalChrome(),
    headless: process.env.BENCH_HEADFUL ? false : true,
    protocolTimeout: 180_000,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio'],
  });
  const page = (await browser.pages())[0] ?? (await browser.newPage());
  return {
    browser,
    page,
    info: { mode: 'local' },
    async close() {
      await browser.close().catch(() => {});
    },
  };
}

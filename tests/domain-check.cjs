const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const executablePath = process.env.CHROMIUM_PATH || '/usr/local/bin/chromium';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const origin = new URL(base).origin;

    await page.goto(`${base}/index.html`, { waitUntil: 'load' });
    const home = await page.evaluate(() => ({
      canonical: document.querySelector('link[rel="canonical"]')?.href,
      robots: document.querySelector('meta[name="robots"]')?.content,
      siteUrl: window.UniBuddy_CONFIG?.siteUrl
    }));
    assert.equal(home.canonical, `${origin}/`);
    assert.equal(home.robots, 'index,follow');
    assert.equal(home.siteUrl, origin, 'auth redirect origin should follow the current host');

    await page.goto(`${base}/community.html`, { waitUntil: 'load' });
    const appRoute = await page.evaluate(() => ({
      canonical: document.querySelector('link[rel="canonical"]')?.href,
      robots: document.querySelector('meta[name="robots"]')?.content
    }));
    assert.equal(appRoute.canonical, `${origin}/community`);
    assert.equal(appRoute.robots, 'noindex,nofollow');
    assert.deepEqual(errors, []);
    console.log('Host-aware canonical, robots and auth-origin checks: PASS');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
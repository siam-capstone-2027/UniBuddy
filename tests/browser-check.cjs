// Start `python3 -m http.server 8765` first. Requires Playwright + Chromium.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const executablePath = process.env.CHROMIUM_PATH || '/usr/local/bin/chromium';
(async () => {
 const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox'] });
 const routes = [...fs.readdirSync(process.cwd()).filter(f => f.endsWith('.html')), 'demo/index.html'];
 const problems = []; let loads = 0;
 for (const theme of ['light', 'dark']) for (const width of [320, 390, 768, 1024, 1440]) {
  const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await context.addInitScript(t => localStorage.setItem('ubTheme', t), theme);
  const page = await context.newPage();
  page.on('pageerror', e => problems.push(`JS ${theme} ${width}: ${e.message}`));
  for (const route of routes) {
   const response = await page.goto(`${base}/${route}`, {waitUntil:'load'}); loads++;
   if (!response || response.status() !== 200) problems.push(`HTTP ${route}`);
   const result = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    unlabelled: [...document.querySelectorAll('button,input,select')].filter(x => !x.disabled && !x.getAttribute('aria-label') && !x.labels?.length && !x.textContent.trim()).map(x => x.outerHTML.slice(0,100)),
    brokenAnchors: [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.getAttribute('href').slice(1))).map(a => a.outerHTML.slice(0,100))
   }));
   if (result.overflow > 1) problems.push(`Overflow ${theme} ${width} ${route}: ${result.overflow}`);
   if (result.unlabelled.length) problems.push(`Label ${route}: ${result.unlabelled}`);
   if (result.brokenAnchors.length) problems.push(`Anchor ${route}: ${result.brokenAnchors}`);
  }
  await context.close();
 }
 const context = await browser.newContext({viewport:{width:390,height:844}}), page = await context.newPage();
 await page.goto(`${base}/courses.html`);
 if ((await page.locator('.course-card h2').allTextContents()).some(x=>x==='Untitled course')) problems.push('Untitled initial catalogue card');
 await page.fill('#courseSearch','EEE 4209');
 if (!(await page.locator('.course-card').count())) problems.push('Course search failed');
 await page.locator('.course-card .card-link').first().click();
 if (await page.locator('#courseDetail h1').innerText() === 'Course not found') problems.push('Course detail failed');
 await page.goto(`${base}/courses.html`); await page.click('#nextPage');
 if (!(await page.locator('#pageLabel').innerText()).startsWith('Page 2 ')) problems.push('Pagination failed');
 await page.fill('#courseSearch','no-such-course-987654321');
 if (!(await page.locator('#courseGrid').innerText()).includes('No courses match')) problems.push('Empty search failed');
 await page.click('.menu-toggle'); if (await page.locator('.menu-toggle').getAttribute('aria-expanded') !== 'true') problems.push('Menu open failed');
 await page.keyboard.press('Escape'); if (await page.locator('.menu-toggle').getAttribute('aria-expanded') !== 'false') problems.push('Menu escape failed');
 const before = await page.locator('html').getAttribute('data-theme'); await page.click('.theme-toggle');
 if (before === await page.locator('html').getAttribute('data-theme')) problems.push('Theme toggle failed');
 await context.close(); await browser.close();
 console.log(`Route loads: ${loads}; issues: ${problems.length}`); problems.forEach(x=>console.log(x));
 process.exitCode = problems.length ? 1 : 0;
})().catch(e=>{console.error(e);process.exitCode=1});

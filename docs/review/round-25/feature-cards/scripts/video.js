// Round 25: a screen recording of "More than a taskbar" (Playwright video), for frame strips.
// Usage: node video.js OUTDIR width height secs [cardIndexToCentre]
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2];
const W = +(process.argv[3] || 1440), H = +(process.argv[4] || 900);
const SECS = +(process.argv[5] || 20);
const centre = process.argv[6];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: W < 500, hasTouch: W < 500, reducedMotion: process.env.RM ? 'reduce' : 'no-preference', recordVideo: { dir: OUT, size: { width: W, height: H } } });
  const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3419}/?glassdebug&glassguard=off`, { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  await p.mouse.move(5, 5); await p.mouse.wheel(0, 60);
  await p.evaluate(() => { location.hash = 'more'; });
  await p.waitForTimeout(2500);
  await p.addStyleTag({ content: '.topnav,.back-to-top,.kd-sbar{visibility:hidden!important}' + (process.env.ONLY ? `.mtt-art:not([data-mtt=${process.env.ONLY}]){display:none!important}` : '') });
  await p.waitForTimeout(300);
  const t0 = await p.evaluate((centre) => {
    const cards = [...document.querySelectorAll('#more .mtt-card')];
    if (centre !== undefined && centre !== null) { const r = cards[+centre].querySelector('.mtt-art').getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2); }
    else { const g = document.querySelector('#more .mtt-grid'); scrollTo(0, scrollY + g.getBoundingClientRect().top - 8); }
    return performance.now();
  }, centre);
  const start = Date.now();
  await p.waitForTimeout(SECS * 1000);
  const boxes = await p.evaluate(() => [...document.querySelectorAll('#more .mtt-art')].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }));
  const steps = await p.evaluate(() => [...document.querySelectorAll('#more .mtt-art')].map((e) => e.getAttribute('data-mtt-step')));
  const video = p.video();
  await c.close();
  const path = await video.path();
  fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ boxes, steps, video: path, startOffsetMs: null, errs }));
  console.log(JSON.stringify({ boxes, steps, path, errs }));
  await b.close();
})();

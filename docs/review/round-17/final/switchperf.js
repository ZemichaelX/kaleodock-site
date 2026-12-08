// Scene switching at the top of the page, 1440x900, WebGL on: Alt + 1..7 then Alt + 0, twice, 1.2s apart.
// Long tasks (over 50ms) and frame times while switching. Builds interleaved.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ports = (process.env.PORTS || '3204,3202,3204,3202,3204,3202').split(',').map(Number);
  for (const B of ports) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.addInitScript(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); });
    if (process.env.ROUTE) await p.route('**/api.open-meteo.com/**', (r) => r.abort()); // routing turns the HTTP cache off
    await p.goto(`http://localhost:${B}/${process.env.Q || ''}`, { waitUntil: 'load' }); if (process.env.CSS) await p.addStyleTag({ content: process.env.CSS });
    for (let k = 0; k < 50 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(200);
    // Warm: one pass through the Scenes (first switch to each compiles and loads its wallpaper).
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(900); }
    await p.waitForTimeout(2000);
    await p.evaluate(() => { window.__lt0 = window.__lt.length; window.__f = []; let last = performance.now(); const f = (t) => { window.__f.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    for (let r = 0; r < 2; r++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const res = await p.evaluate(() => { window.__stop = true; const f = window.__f.slice(3).sort((a, b) => a - b); const q = (x) => Math.round(f[Math.floor(f.length * x)]); const lt = window.__lt.slice(window.__lt0); return { glass: document.documentElement.dataset.glass, frames: f.length, p50: q(0.5), p95: q(0.95), max: Math.round(f[f.length - 1]), over50: f.filter((x) => x > 50).length, longTasks: lt.length, maxLong: Math.max(0, ...lt) }; });
    console.log(B === 3410 ? "base(f814fc3) " : "r17-walls     ", JSON.stringify(res));
    await c.close();
  }
  await b.close();
})();

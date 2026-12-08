// Round 17: round 16's Scene-switch A/B (docs/review/round-16/perf/switchperf.js), with the
// builds and the viewport as settings. At the top of the page, WebGL on: a warm pass through
// the Scenes, then Alt + 1..7 and Alt + 0, twice, 1.2s apart (16 switches). Long tasks (over
// 50ms) and frame times while switching. Builds interleaved.
//
// Usage (headful, software GL):
//   xvfb-run -a -s "-screen 0 1920x1200x24" node switchperf.js
//   PORTS=3413,3412,3413,3412 NAMES=3413:base,3412:r17 VIEWPORT=1440x900
const { chromium } = require('playwright');
const ports = (process.env.PORTS || '3413,3412,3413,3412,3413,3412,3413,3412').split(',').map(Number);
const names = Object.fromEntries((process.env.NAMES || '3413:base,3412:r17-short').split(',').map((s) => s.split(':')));
const [VW, VH] = (process.env.VIEWPORT || '1440x900').split('x').map(Number);
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const B of ports) {
    const c = await b.newContext({ viewport: { width: VW, height: VH } });
    const p = await c.newPage();
    await p.addInitScript(() => {
      window.__lt = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
    });
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/`, { waitUntil: 'load' });
    for (let k = 0; k < 50 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(200);
    // Warm: one pass through the Scenes (the first switch to each compiles and loads its wallpaper).
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(900); }
    await p.waitForTimeout(2000);
    await p.evaluate(() => {
      window.__lt0 = window.__lt.length;
      window.__f = [];
      let last = performance.now();
      const f = (t) => { window.__f.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
    for (let r = 0; r < 2; r++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const res = await p.evaluate(() => {
      window.__stop = true;
      const f = window.__f.slice(3).sort((a, b) => a - b);
      const q = (x) => Math.round(f[Math.floor(f.length * x)]);
      const lt = window.__lt.slice(window.__lt0);
      return { glass: document.documentElement.dataset.glass, frames: f.length, p50: q(0.5), p95: q(0.95), max: Math.round(f[f.length - 1]), over50: f.filter((x) => x > 50).length, longTasks: lt.length, maxLong: Math.max(0, ...lt) };
    });
    console.log(`${(names[B] || B).padEnd(10)} ${VW}x${VH}`, JSON.stringify(res));
    await c.close();
  }
  await b.close();
})();

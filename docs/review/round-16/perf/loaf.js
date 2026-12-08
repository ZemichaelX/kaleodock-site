// Scene switching at the top (1440x900), as switchperf.js, but every long animation frame over 50ms
// broken down: scripts (invoker, ms), style and layout (ms), render. Plus long tasks.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const B of (process.env.PORTS || '3202').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.addInitScript(() => {
      window.__lt = []; window.__loaf = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ d: Math.round(e.duration), block: Math.round(e.blockingDuration), sl: Math.round(e.startTime + e.duration - e.styleAndLayoutStart), render: Math.round(e.startTime + e.duration - e.renderStart), scripts: e.scripts.map((s) => `${s.invoker || s.invokerType}:${Math.round(s.duration)}${s.forcedStyleAndLayoutDuration ? '(forced ' + Math.round(s.forcedStyleAndLayoutDuration) + ')' : ''} ${(s.sourceFunctionName || '')}@${(s.sourceURL || '').split('/').pop()}:${s.sourceCharPosition}`) }))).observe({ type: 'long-animation-frame', buffered: true });
    });
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/${process.env.Q || ''}`, { waitUntil: 'load' });
    for (let k = 0; k < 50 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(200);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(900); }
    await p.waitForTimeout(2000);
    await p.evaluate(() => { window.__lt0 = window.__lt.length; window.__l0 = window.__loaf.length; });
    for (let r = 0; r < 2; r++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const res = await p.evaluate(() => ({ lt: window.__lt.slice(window.__lt0), loaf: window.__loaf.slice(window.__l0).filter((x) => x.block > 0) }));
    console.log(B, 'longTasks', JSON.stringify(res.lt));
    for (const f of res.loaf) console.log('  frame', f.d, 'blocking', f.block, 'style+layout', f.sl, 'render', f.render, '|', f.scripts.join(' ; '));
    await c.close();
  }
  await b.close();
})();

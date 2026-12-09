// Scene switching (Alt + 1..7, 0, after a warm pass): Long Animation Frames split into script, style and layout, and the rest of rendering.
// Also every resource fetched during the measured switches. Builds interleaved. Q='?glassguard=off' forces WebGL.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const B of (process.env.PORTS || '3410,3411').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.addInitScript(() => {
      window.__loaf = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ d: e.duration, block: e.blockingDuration, script: e.scripts.reduce((a, s) => a + s.duration, 0), forced: e.scripts.reduce((a, s) => a + s.forcedStyleAndLayoutDuration, 0), style: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0, render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0 }))).observe({ type: 'long-animation-frame', buffered: true });
    });
    await p.goto(`http://localhost:${B}/${process.env.Q || ''}`, { waitUntil: 'load' });
    for (let k = 0; k < 60 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(250);
    const glass = await p.evaluate(() => document.documentElement.dataset.glass);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
    await p.waitForTimeout(2500);
    await p.evaluate(() => { window.__l0 = window.__loaf.length; window.__r0 = performance.getEntriesByType('resource').length; });
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1800); }
    const r = await p.evaluate(() => {
      const L = window.__loaf.slice(window.__l0); const sum = (k) => Math.round(L.reduce((a, f) => a + f[k], 0));
      const res = performance.getEntriesByType('resource').slice(window.__r0).map((e) => `${e.name.replace(location.origin, '').slice(0, 70)} t=${Math.round(e.transferSize)}`);
      return { frames: L.length, total: sum('d'), blocking: sum('block'), script: sum('script'), forced: sum('forced'), styleLayout: sum('style'), render: sum('render'), over200: L.filter((f) => f.d > 200).length, max: Math.round(Math.max(0, ...L.map((f) => f.d))), res };
    });
    const { res, ...rest } = r;
    console.log(`${B === 3410 ? 'base     ' : 'r17-walls'} glass=${glass} ${JSON.stringify(rest)}`);
    if (process.env.RES) console.log('   fetched during switches:', res.join(' | ') || 'none');
    await c.close();
  }
  await b.close();
})();

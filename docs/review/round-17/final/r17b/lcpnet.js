// Throttled network (10 Mbps, 40 ms), CPU 4x: when each wallpaper and font request starts and ends against LCP.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const vp of ['1440', '390']) for (let rep = 0; rep < 3; rep++) for (const port of [3410, 3411, 3412]) {
    const c = await b.newContext(vp === '1440' ? { viewport: { width: 1440, height: 900 } } : { userAgent: devices['Pixel 7'].userAgent, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const p = await c.newPage();
    const cdp = await c.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 });
    await p.route('**/api.open-meteo.com/**', (x) => x.abort());
    await p.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true }); });
    await p.goto(`http://localhost:${port}/`, { waitUntil: 'load', timeout: 90000 });
    await p.waitForTimeout(5000);
    const r = await p.evaluate(() => ({ heroEnd: Math.round(Math.max(0, ...performance.getEntriesByType("resource").filter((e) => /hero-/.test(e.name)).slice(0, 1).map((e) => e.responseEnd))), lcp: Math.round(window.__lcp), res: performance.getEntriesByType('resource').filter((e) => /wallpapers|woff2|\.js|\.css/.test(e.name)).map((e) => ({ n: e.name.replace(/^.*\//, '').replace(/\?.*/, '').slice(0, 28), s: Math.round(e.startTime), d: Math.round(e.responseEnd), kb: Math.round(e.transferSize / 1024) })) }));
    const before = r.res.filter((x) => x.s < r.lcp);
    const kb = (f) => before.filter(f).reduce((a, x) => a + x.kb, 0);
    console.log(`${port} ${vp}: LCP ${r.lcp}ms heroEnd ${r.heroEnd}ms; started before LCP: wallpapers ${kb((x) => /hero|desk|thumb|swatch|wall-/.test(x.n))}KB [${before.filter((x) => /hero/.test(x.n)).map((x) => `${x.n} ${x.kb}KB ${x.s}-${x.d}`).join('; ')}], js ${kb((x) => /\.js$/.test(x.n))}KB, fonts ${kb((x) => /woff2/.test(x.n))}KB`);
    await c.close();
  }
  await b.close();
})();

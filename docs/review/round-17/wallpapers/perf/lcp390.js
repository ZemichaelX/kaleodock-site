// 390 (mobile, CPU 4x): FCP and LCP for variants, interleaved. VARIANTS=base,new,new-nopreload,new-nopicture
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const variants = (process.env.VARIANTS || 'base,new,new-nopreload').split(',');
  const runs = +(process.env.RUNS || 7);
  const out = {};
  for (let r = 0; r < runs; r++) for (const v of variants) {
    const port = v === 'base' ? 3410 : 3411;
    const c = await b.newContext({ userAgent: devices['Pixel 7'].userAgent, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const p = await c.newPage();
    const cdp = await c.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    // Every variant goes through the same route (routing turns the HTTP cache off; contexts are cold anyway).
    await p.route('**/*', async (route) => {
      const req = route.request();
      if (req.resourceType() !== 'document') return route.continue();
      const res = await route.fetch();
      let body = await res.text();
      if (v.includes('nopreload')) body = body.replace(/<link rel="preload" as="image" type="image\/avif"[^>]*>/g, '');
      if (v.includes('nopicture')) body = body.replace(/<picture>[\s\S]*?<\/picture>/, '');
      return route.fulfill({ response: res, body });
    });
    await p.addInitScript(() => { window.__lcp = []; window.__fcp = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push(Math.round(e.startTime)))).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.name === 'first-contentful-paint') window.__fcp = Math.round(e.startTime); })).observe({ type: 'paint', buffered: true }); });
    await p.goto(`http://localhost:${port}/`, { waitUntil: 'load', timeout: 90000 });
    await p.waitForTimeout(3000);
    const [lcp, fcp] = await p.evaluate(() => [window.__lcp[window.__lcp.length - 1], window.__fcp]);
    (out[v] ||= { lcp: [], fcp: [] }); out[v].lcp.push(lcp); out[v].fcp.push(fcp);
    await c.close();
  }
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  for (const [v, o] of Object.entries(out)) console.log(`${v.padEnd(16)} LCP ${o.lcp.join(', ')} median ${med(o.lcp)} | FCP median ${med(o.fcp)}`);
  await b.close();
})();

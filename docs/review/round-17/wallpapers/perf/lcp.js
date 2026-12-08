// LCP at 1440x900 (desktop) and 390 (mobile emulation), CPU 4x throttled, cold cache, 3 runs each, builds interleaved.
// NET=1 also throttles the network (10 Mbps down, 40 ms RTT). Usage: PORTS=3410,3411 node lcp.js
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ports = (process.env.PORTS || '3410,3411').split(',');
  const runs = +(process.env.RUNS || 3);
  const vps = (process.env.VPS || '1440,390').split(',');
  const out = {};
  for (const vp of vps) for (let r = 0; r < runs; r++) for (const port of ports) {
    const ctxOpts = vp === '1440' ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } : { userAgent: devices['Pixel 7'].userAgent, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
    const c = await b.newContext(ctxOpts);
    const p = await c.newPage();
    const cdp = await c.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    if (process.env.NET) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 }); }
    await p.route('**/api.open-meteo.com/**', (x) => x.abort());
    const imgs = [];
    p.on('response', async (res) => { const u = res.url(); if (/\.(avif|webp|jpe?g|png)(\?|$)/.test(u) && /wallpapers|painted|_next\/image/.test(u)) { let n = 0; try { n = (await res.body()).length; } catch {} imgs.push(`${u.replace(/^https?:\/\/[^/]+/, '')} ${Math.round(n / 1024)}KB ${res.status()}`); } });
    await p.addInitScript(() => { window.__lcp = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push({ t: Math.round(e.startTime), el: e.element ? e.element.tagName + '.' + (e.element.className || '').toString().slice(0, 40) : '', url: (e.url || '').replace(/^https?:\/\/[^/]+/, ''), size: e.size }))).observe({ type: 'largest-contentful-paint', buffered: true }); });
    await p.goto(`http://localhost:${port}/`, { waitUntil: 'load', timeout: 90000 });
    await p.waitForTimeout(+(process.env.WAIT || 6000));
    const l = await p.evaluate(() => window.__lcp);
    const last = l[l.length - 1] || {};
    (out[`${port} ${vp}`] ||= []).push(last.t);
    console.log(`${port} ${vp} run${r + 1}: LCP ${last.t}ms ${last.el} ${last.url} size=${last.size}`);
    if (r === 0 || process.env.ALLIMG) console.log('   images by then:', imgs.join(', '));
    await c.close();
  }
  for (const [k, v] of Object.entries(out)) { const s = [...v].sort((a, z) => a - z); console.log(`${k}: runs ${v.join(', ')} median ${s[Math.floor(s.length / 2)]}ms`); }
  await b.close();
})();

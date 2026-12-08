// Which wallpaper files go over the network (not from cache), how often, and what the hero shows after each switch.
// Usage: PORT=3411 VP=1440|390 node netcheck.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const vp = process.env.VP || '1440';
  const c = await b.newContext(vp === '1440' ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(String(e)));
  if (process.env.ROUTE) await p.route('**/api.open-meteo.com/**', (r) => r.abort()); // routing turns Playwright's HTTP cache off
  const cdp = await c.newCDPSession(p);
  await cdp.send('Network.enable');
  const reqs = new Map(); const isHttp = (u) => /^https?:/.test(u);
  const net = {};
  cdp.on('Network.requestWillBeSent', (e) => isHttp(e.request.url) && reqs.set(e.requestId, { url: e.request.url, type: e.type, t: e.timestamp }));
  cdp.on('Network.responseReceived', (e) => {
    const r = reqs.get(e.requestId); if (!r || !/\/(wallpapers|painted)\//.test(r.url)) return;
    const u = r.url.replace(/^https?:\/\/[^/]+/, '');
    const k = e.response.fromDiskCache || e.response.fromPrefetchCache ? 'cache' : `net:${e.response.status}`;
    (net[u] ||= []).push(`${k}(${r.type})`);
  });
  cdp.on('Network.requestServedFromCache', (e) => { const r = reqs.get(e.requestId); if (r) { const u = r.url.replace(/^https?:\/\/[^/]+/, ''); (net[u] ||= []).push(`memcache(${r.type})`); } });
  await p.goto(`http://localhost:${process.env.PORT}/`, { waitUntil: 'load' });
  for (let k = 0; k < 40 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(250);
  await p.waitForTimeout(9000);
  const hero = await p.evaluate(() => [...document.querySelectorAll('#top .desktop img')].map((i) => i.currentSrc.replace(location.origin, '')).slice(0, 3));
  console.log('glass', await p.evaluate(() => document.documentElement.dataset.glass), 'hero imgs', hero);
  const before = JSON.parse(JSON.stringify(net));
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) {
    await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200);
    const s = await p.evaluate(() => ({ imgs: [...document.querySelectorAll('#top .desktop > div > img, #top .desktop > div > picture > img')].map((i) => i.currentSrc.replace(location.origin, '').split('/').slice(-2).join('/')), leg: document.querySelector('#top .hi-text')?.dataset.legInk ?? document.querySelector('#top .hi-card')?.dataset.legInk, ink: document.querySelector('#top .kdock')?.dataset.legInk, tone: document.documentElement.dataset.wallTone }));
    console.log(`Alt+${k}`, JSON.stringify(s));
  }
  console.log('\nwallpaper files, by how they arrived (before switching):');
  for (const [u, v] of Object.entries(before).sort()) console.log(' ', u, v.join(' '));
  console.log('\nfetched during the 16 switches (new entries):');
  for (const [u, v] of Object.entries(net)) { const n = v.length - (before[u]?.length ?? 0); if (n > 0) console.log(' ', u, v.slice(-n).join(' ')); }
  console.log('errors:', errs.slice(0, 5));
  await b.close();
})();

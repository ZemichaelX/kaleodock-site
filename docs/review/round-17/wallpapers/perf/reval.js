// Does a Scene switch go to the server for its wallpaper? Resource timing entries per hero file (transfer and body sizes).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send('Network.enable');
  const log = [];
  const reqs = new Map();
  cdp.on('Network.requestWillBeSent', (e) => reqs.set(e.requestId, e.request.url));
  cdp.on('Network.responseReceived', (e) => { const u = reqs.get(e.requestId); if (u && /hero-1440/.test(u)) log.push({ u: u.split('/').slice(-2).join('/'), s: e.response.status, disk: e.response.fromDiskCache, hdr: e.response.requestHeaders?.['If-None-Match'] || e.response.requestHeaders?.['if-none-match'] || '' }); });
  cdp.on('Network.loadingFinished', (e) => { const u = reqs.get(e.requestId); if (u && /hero-1440/.test(u)) log.push({ u: u.split('/').slice(-2).join('/'), bytes: e.encodedDataLength }); });
  await p.goto(`http://localhost:${process.env.PORT}/`, { waitUntil: 'load' });
  await p.waitForTimeout(9000);
  log.push('--- switches');
  for (const k of [1, 2, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
  console.log(log.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n'));
  await b.close();
})();

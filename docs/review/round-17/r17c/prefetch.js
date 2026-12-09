// Idle prefetch of the Scenes' hero files: on a fast connection (default), on a slow one
// (CDP: 3G-like, so navigator.connection reports a lower effective type), and with Save-Data.
// Then a hover on the Scene keys fetches that Scene's file.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const mode of ['fast', 'slow', 'savedata']) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await c.newPage();
    const cdp = await c.newCDPSession(p);
    if (mode === 'slow') { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 200 * 1024 / 8, connectionType: 'cellular3g' }); }
    if (mode === 'savedata') await p.addInitScript(() => { const c = navigator.connection; if (c) Object.defineProperty(c, 'saveData', { get: () => true }); });
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    const got = [];
    p.on('request', (r) => { const m = r.url().match(/wallpapers\/scenes\/([a-z]+)\/hero-/); if (m) got.push(m[1]); });
    await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load', timeout: 120000 });
    await p.waitForTimeout(mode === 'slow' ? 15000 : 8000);
    const eff = await p.evaluate(() => `${navigator.connection?.effectiveType}/${navigator.connection?.saveData}`);
    const before = [...new Set(got)];
    await p.hover('#top .hk-keys button[aria-label^="Stream"]');
    await p.waitForTimeout(mode === 'slow' ? 4000 : 1500);
    const after = [...new Set(got)].filter((x) => !before.includes(x));
    console.log(`${mode} (connection ${eff}): Scene files fetched while idle: [${before.join(', ')}]; after hovering key 3: [${after.join(', ')}]`);
    await c.close();
  }
  await b.close();
})();

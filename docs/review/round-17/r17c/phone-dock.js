const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const size of ['S', 'M', 'L']) {
    const c = await b.newContext({ ...devices['Pixel 7'], viewport: { width: 390, height: 844 } });
    await c.addInitScript((s) => localStorage.setItem('kaleo-dock-setup-v1', JSON.stringify({ layouts: {}, edge: 'bottom', size: s, shape: 'full', battery: 'liquid' })), size);
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto('http://localhost:3411/?nogl=1', { waitUntil: 'load' });
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => { const d = document.querySelector('#top .kdock')?.getBoundingClientRect(); const k = document.querySelector('#top .hk-keys')?.getBoundingClientRect(); return { dockH: d && Math.round(d.height), keysBottom: k && Math.round(k.bottom), dockTop: d && Math.round(d.top) }; });
    await p.screenshot({ path: `/tmp/claude-0/r17/dock17c/390-${size}.jpg`, type: 'jpeg', quality: 80, fullPage: false });
    console.log(size, JSON.stringify(r));
    await c.close();
  }
  await b.close();
})();

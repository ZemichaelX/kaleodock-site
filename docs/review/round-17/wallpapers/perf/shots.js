// Before/after screenshots: every Scene at 1440x900 and 390, /wallpapers (Desktop and Scene sets), the Edit tray swatches.
// Usage: OUT=dir PORT=3411 LABEL=after node shots.js
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.env.OUT; const PORT = process.env.PORT; const L = process.env.LABEL || 'after';
fs.mkdirSync(OUT, { recursive: true });
const IDS = ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const shot = (p, name, opts = {}) => p.screenshot({ path: `${OUT}/${L}-${name}.jpg`, type: 'jpeg', quality: 72, ...opts });
  for (const [vp, opts] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const c = await b.newContext(opts); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
    for (let k = 0; k < 40 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(250);
    await p.waitForTimeout(2500);
    for (let k = 1; k <= 8; k++) {
      const key = k % 8; // 1..7 then 0
      await p.keyboard.press(`Alt+${key}`);
      await p.waitForTimeout(2200);
      await shot(p, `${vp}-${key}-${IDS[key]}`);
    }
    if (vp === '1440') {
      await p.keyboard.press('Alt+0'); await p.waitForTimeout(1500);
      const btn = p.locator('[data-edit-toggle]').first();
      if (await btn.count()) {
        await btn.click(); await p.waitForTimeout(1500);
        const tray = p.locator('.edit-tray').first();
        if (await tray.count()) await tray.screenshot({ path: `${OUT}/${L}-1440-edit-tray.jpg`, type: 'jpeg', quality: 80 });
        await shot(p, '1440-edit-mode');
      }
      // The dock's wallpaper picker, opened on the desktop.
      await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.waitForTimeout(2500);
      const wb = p.locator('.wpk-btn').first();
      if (await wb.count()) { await wb.click(); await p.waitForTimeout(1200); const pn = p.locator('.wpk-panel').first(); if (await pn.count()) await pn.screenshot({ path: `${OUT}/${L}-1440-picker.jpg`, type: 'jpeg', quality: 80 }); }
    }
    // /wallpapers: the header, the Desktop set and the Scene sets.
    await p.goto(`http://localhost:${PORT}/wallpapers`, { waitUntil: 'load' }); await p.waitForTimeout(2000);
    await shot(p, `${vp}-wallpapers-top`);
    for (const set of ['desktop', 'scenes']) {
      await p.goto(`http://localhost:${PORT}/wallpapers#${set}`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
      const res = p.locator('.wpx-results').first();
      await res.scrollIntoViewIfNeeded().catch(() => {});
      await p.waitForTimeout(1500);
      if (await res.count()) await res.screenshot({ path: `${OUT}/${L}-${vp}-wallpapers-${set}.jpg`, type: 'jpeg', quality: 72 }).catch((e) => console.log('shot failed', set, e.message));
    }
    await c.close();
  }
  await b.close();
  console.log('done', L);
})();

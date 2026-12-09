// Every Scene at 1440x900, 1366x768, 1920x1080 and 390x844. Alt+0..7 switches Scene.
const { chromium } = require('playwright');
const PORT = process.env.PORT || 3411, OUT = process.argv[2];
const SC = ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'];
const SIZES = [[1440, 900, 1], [1366, 768, 1], [1920, 1080, 1], [390, 844, 2]];
(async () => {
  const b = await chromium.launch();
  for (const [w, h, d] of SIZES) {
    const phone = w < 768;
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, colorScheme: process.env.SCHEME === 'dark' ? 'dark' : 'light', ...(phone ? { isMobile: true, hasTouch: true } : {}) });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
    await p.waitForTimeout(3000);
    for (let i = 0; i < (process.env.ONLY_DESKTOP ? 1 : 8); i++) {
      await p.keyboard.press(`Alt+${i}`);
      await p.waitForTimeout(3000);
      const sc = await p.evaluate(() => document.documentElement.dataset.scene || document.querySelector('[data-scene]')?.getAttribute('data-scene'));
      await p.screenshot({ path: `${OUT}/${w}x${h}-${i}-${SC[i]}${process.env.SCHEME === 'dark' ? '-dark' : ''}.jpg`, type: 'jpeg', quality: 82 });
      console.log(w, h, i, SC[i], 'scene attr:', sc);
    }
    await c.close();
  }
  await b.close();
})();

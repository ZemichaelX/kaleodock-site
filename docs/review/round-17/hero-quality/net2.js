const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [w, h, d, scheme] of [[1440, 900, 1, 'light'], [1440, 900, 2, 'light'], [1440, 900, 1, 'dark'], [1440, 900, 2, 'dark'], [390, 844, 3, 'dark'], [1920, 1080, 1, 'dark']]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, colorScheme: scheme, ...(w < 768 ? { isMobile: true, hasTouch: true } : {}) });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    const got = [];
    p.on('response', async (r) => { const u = r.url(); if (/\/wallpapers\/.*hero-/.test(u)) { let n = 0; try { n = (await r.body()).length; } catch {} got.push(`${u.replace(/^.*wallpapers\//, '').replace(/\?.*/, '')} ${Math.round(n / 1024)}KB`); } });
    await p.goto(`http://localhost:${process.env.PORT || 3411}/`, { waitUntil: 'load' });
    await p.waitForTimeout(3500);
    const st = await p.evaluate(() => ({ ink: document.querySelector('.desktop')?.dataset.wallInk || '-', tone: document.documentElement.dataset.wallTone, legDock: document.querySelector('.kdock')?.dataset.legInk, legText: document.querySelector('.hi-text')?.dataset.legInk, img: document.querySelector('.desktop picture img')?.currentSrc.replace(/^.*wallpapers\//, '').replace(/\?.*/, '') }));
    console.log(`${w}x${h}@${d} ${scheme}: shows ${st.img} | ink ${st.ink} tone ${st.tone} legText ${st.legText} legDock ${st.legDock}\n   first 3s hero requests: ${got.slice(0, 6).join(', ')}`);
    await c.close();
  }
  await b.close();
})();

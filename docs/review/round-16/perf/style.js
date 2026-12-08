// Cost of a full style recalc + layout on the hero page: toggles a class on <html> and forces layout, 40 times.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const B of (process.env.PORTS || '3202,3204,3202,3204').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/?nogl=1`, { waitUntil: 'load' }); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      const t = []; const h = document.documentElement;
      for (let i = 0; i < 40; i++) { const s = performance.now(); h.classList.toggle('zz-probe'); h.style.setProperty('--zz', String(i)); void document.body.offsetHeight; t.push(performance.now() - s); }
      t.sort((a, b) => a - b);
      const sheets = [...document.styleSheets].reduce((n, s) => { try { return n + s.cssRules.length; } catch { return n; } }, 0);
      return { median: +t[20].toFixed(1), p90: +t[36].toFixed(1), rules: sheets, els: document.querySelectorAll('*').length };
    });
    console.log(B, JSON.stringify(r)); await c.close();
  }
  await b.close();
})();

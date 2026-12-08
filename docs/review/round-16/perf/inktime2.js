// Per switch: when the desktop takes the new Scene (data-wall-ink / data-scene changes) vs when legibility attributes change.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  for (const pick of [null, 'abstract/01']) {
    const p = await c.newPage();
    if (pick) await p.addInitScript((pk) => localStorage.setItem('kaleo:wallpaper-picks:v1', JSON.stringify({ desktop: pk })), pick);
    await p.goto('http://localhost:3202/?nogl=1', { waitUntil: 'load' }); await p.waitForTimeout(3500);
    await p.evaluate(() => {
      window.__ev = [];
      const t0 = () => performance.now();
      new MutationObserver((ms) => { for (const m of ms) { const n = m.attributeName; if (/^data-(leg|scene|wall)/.test(n)) window.__ev.push([Math.round(t0()), n, (m.target.className || '').toString().split(' ')[0]]); } }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-leg-ink', 'data-leg-mix', 'data-leg-split', 'data-leg-apps', 'data-leg-widgets', 'data-leg-tray', 'data-scene', 'data-wall-ink'] });
    });
    const out = [];
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) {
      await p.evaluate(() => { window.__ev = []; window.__k = performance.now(); });
      await p.keyboard.press(`Alt+${k}`);
      await p.waitForTimeout(3000);
      const ev = await p.evaluate(() => window.__ev.map(([t, n, c]) => [t - Math.round(window.__k), n, c]));
      const scene = ev.find((e) => /scene|wall/.test(e[1]));
      const legs = ev.filter((e) => /leg/.test(e[1]));
      const at = scene ? scene[0] : null;
      const sameFrame = legs.filter((e) => at !== null && Math.abs(e[0] - at) <= 2).length;
      const later = legs.filter((e) => at === null || e[0] - at > 2);
      out.push(`Alt+${k}: scene commit +${at}ms, leg writes with it ${sameFrame}, later ${later.length}${later.length ? ' (at ' + [...new Set(later.map((e) => e[0]))].join(',') + 'ms: ' + [...new Set(later.map((e) => e[2] + ' ' + e[1]))].slice(0, 6).join('; ') + ')' : ''}`);
    }
    console.log(`== ${pick || 'Scene walls'}`); console.log(out.join('\n'));
    await p.close();
  }
  await b.close();
})();

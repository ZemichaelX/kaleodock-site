// Round 17: does the wide dock hold all its parts, the Wallpaper and Edit buttons included?
//
// For each width from W0 to W1 (step STEP) and each Scene, it reads the dock's three groups
// (apps, widgets, tray) and reports the smallest gap between them (the collapse rules keep
// 16px) and how far the tray's last part sits from the dock's inner right edge (below 0:
// Edit and Show desktop are pushed out of the dock).
//
// SCROLLBAR=1 shows the page's native scrollbar (a touch screen: the site hides it only on
// mouse and trackpad screens, globals.css "Round 9 fixes"), so the layout viewport is
// narrower than window.innerWidth.
//
// Usage: node dockfit.js [port]   W0=1280 W1=1600 STEP=16 H=768 SCROLLBAR=1
const { chromium } = require('playwright');
const PORT = process.argv[2] || 3412;
const SB = !!process.env.SCROLLBAR;
const W0 = +(process.env.W0 || 1280), W1 = +(process.env.W1 || 1600), STEP = +(process.env.STEP || 16), H = +(process.env.H || 768);
(async () => {
  const b = await chromium.launch(SB ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {});
  let worst = Infinity, worstAt = '', bad = 0, n = 0;
  for (let w = W0; w <= W1; w += STEP) {
    const c = await b.newContext({ viewport: { width: w, height: H }, hasTouch: SB });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${PORT}/?nogl=1`, { waitUntil: 'load' });
    await p.waitForSelector('html[data-hydrated]');
    await p.waitForTimeout(1500);
    const line = [];
    for (let k = 0; k < 8; k++) {
      await p.keyboard.press(`Alt+${k}`);
      await p.waitForTimeout(700);
      const r = await p.evaluate(() => {
        const d = document.querySelector('#top .kdock');
        const db = d.getBoundingClientRect();
        const g = (n) => d.querySelector(`[data-g="${n}"]`)?.getBoundingClientRect();
        const a = g('apps'), wg = g('widgets'), t = g('tray');
        const gaps = wg ? [wg.left - a.right, t.left - wg.right] : [t.left - a.right];
        const last = [...d.querySelector('[data-g="tray"]').children].pop().getBoundingClientRect();
        const edit = d.querySelector('[data-edit-toggle]').getBoundingClientRect();
        return { gap: Math.min(...gaps), end: db.right - 9 - last.right, edit: db.right - edit.right, cw: document.documentElement.clientWidth };
      });
      n++;
      if (r.end < -0.5 || r.edit < 0) bad++;
      if (r.end < worst) { worst = r.end; worstAt = `${w} scene ${k}`; }
      line.push(`${k}:${Math.round(r.gap)}/${Math.round(r.end)}`);
      if (k === 7) line.unshift(`cw=${r.cw}`);
    }
    console.log(`${w}x${H} ${line.join(' ')}`);
    await c.close();
  }
  console.log(`runs ${n}, Edit or Show desktop outside the dock: ${bad}; the tightest end: ${Math.round(worst)}px at ${worstAt}`);
  await b.close();
})();

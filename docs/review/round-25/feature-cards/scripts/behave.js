// Round 25: does each card run only when it should? Counts data-mtt-step changes per card.
const { chromium } = require('playwright');
const NAMES = ['scenes', 'island', 'search', 'control', 'tray', 'notes', 'previews', 'screens'];
async function open(b, W, H, rm) {
  const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: W < 500, hasTouch: W < 500, reducedMotion: rm ? 'reduce' : 'no-preference' });
  const p = await c.newPage();
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3419}/?glassdebug&glassguard=off`, { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  await p.mouse.move(5, 5); await p.mouse.wheel(0, 60);
  await p.evaluate(() => { location.hash = 'more'; });
  await p.waitForTimeout(2500);
  await p.evaluate(() => {
    window.__n = {};
    const mo = new MutationObserver((l) => l.forEach((m) => { const k = m.target.getAttribute('data-mtt'); window.__n[k] = (window.__n[k] || 0) + 1; }));
    document.querySelectorAll('#more .mtt-art').forEach((e) => mo.observe(e, { attributes: true, attributeFilter: ['data-mtt-step'] }));
  });
  return { c, p };
}
const count = async (p, ms) => { await p.evaluate(() => { window.__n = {}; }); await p.waitForTimeout(ms); return p.evaluate(() => window.__n); };
const fmt = (n) => NAMES.map((k) => `${k} ${n[k] || 0}`).join(', ');
const centre = (p, sel, i) => p.evaluate(([sel, i]) => { const el = document.querySelectorAll(sel)[i]; const r = el.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2); }, [sel, i]);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  {
    const { c, p } = await open(b, 1440, 900);
    await centre(p, '#more .mtt-grid', 0); await p.waitForTimeout(300);
    console.log('1440, grid on screen, 10 s:  ' + fmt(await count(p, 10000)));
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
    console.log('1440, scrolled to the top, 6 s:  ' + fmt(await count(p, 6000)));
    await centre(p, '#more .mtt-grid', 0); await p.waitForTimeout(300);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    console.log('1440, on screen, tab hidden, 6 s:  ' + fmt(await count(p, 6000)));
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
    console.log('1440, tab visible again, 6 s:  ' + fmt(await count(p, 6000)));
    // Turns: one card at a time from 768px, going round the grid.
    await p.evaluate(() => { window.__tl = []; const t0 = performance.now(); const mo = new MutationObserver((l) => l.forEach((m) => window.__tl.push([Math.round(performance.now() - t0), m.target.getAttribute('data-mtt'), m.target.getAttribute('data-mtt-step')]))); document.querySelectorAll('#more .mtt-art').forEach((e) => mo.observe(e, { attributes: true, attributeFilter: ['data-mtt-step'] })); });
    await p.waitForTimeout(50000);
    const tl = await p.evaluate(() => window.__tl);
    const order = []; for (const [, k] of tl) if (order[order.length - 1] !== k) order.push(k);
    let overlap = 0; for (const [t, k] of tl) if (tl.some(([u, j]) => j !== k && Math.abs(u - t) < 400)) overlap++;
    console.log(`1440, 50 s of turns: ${tl.length} steps; turn order ${order.join(' > ')}; steps within 400 ms of another card's step: ${overlap} (hand-overs only)`);
    await c.close();
  }
  {
    const { c, p } = await open(b, 390, 844);
    for (const i of [0, 2, 5]) {
      await centre(p, '#more .mtt-card', i); await p.waitForTimeout(400);
      console.log(`390, card ${NAMES[i]} centred, 8 s:  ` + fmt(await count(p, 8000)));
    }
    await c.close();
  }
  {
    const { c, p } = await open(b, 1440, 900, true);
    await centre(p, '#more .mtt-grid', 0); await p.waitForTimeout(300);
    const n = await count(p, 6000);
    const steps = await p.evaluate(() => [...document.querySelectorAll('#more .mtt-art')].map((e) => `${e.getAttribute('data-mtt')}=${e.getAttribute('data-mtt-step')}`).join(' '));
    console.log('1440 reduced motion, 6 s:  ' + fmt(n) + '\n  steps: ' + steps);
    await p.addStyleTag({ content: '.topnav,.back-to-top,.kd-sbar{visibility:hidden!important}' });
    const g = await p.$('#more .mtt-grid');
    await g.screenshot({ path: process.argv[2] + '/reduced-1440.jpg', type: 'jpeg', quality: 85 });
    await c.close();
  }
  await b.close();
})();

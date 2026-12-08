// Idle hero: what keeps running per frame when nothing happens (1440x900, WebGL on, toast and hint held back).
// Lists the running animations and counts rAF callbacks the page itself schedules over 3 s. PORTS=3382,3202
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const port of (process.env.PORTS || '3382').split(',')) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.addInitScript(() => {
      try { sessionStorage.setItem('kd-scene-hint', '1'); sessionStorage.setItem('kd-toast-v1', '1'); } catch {}
      // Count requestAnimationFrame calls made by the page.
      const raf = window.requestAnimationFrame.bind(window);
      window.__raf = 0;
      window.requestAnimationFrame = (cb) => { window.__raf++; return raf(cb); };
    });
    await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await p.waitForTimeout(9000);
    const r = await p.evaluate(async () => {
      const a0 = window.__raf;
      await new Promise((r) => setTimeout(r, 3000));
      const anims = document.getAnimations().filter((a) => a.playState === 'running').map((a) => {
        const t = a.effect?.target;
        return `${a.animationName || a.constructor.name}@${t?.className?.baseVal ?? t?.className ?? ''}`.slice(0, 70);
      });
      const by = {};
      anims.forEach((k) => (by[k] = (by[k] || 0) + 1));
      return { rafPer3s: window.__raf - a0, running: by };
    });
    console.log(port, JSON.stringify(r, null, 1));
    await c.close();
  }
  await b.close();
})();

// Round 15: the cost of a Scene recolour on its own. Home page at 1440x900, WebGL off, every
// section mounted (one scroll down and back up), at the top: write the next Scene's colour
// variables on the root exactly as applySceneToRoot does, then force style and layout and time
// it. 24 recolours per run; median and max, in ms. CSS= injects extra CSS (to test a fix on main).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const B of (process.env.PORTS || '3204,3202').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/?nogl=1`, { waitUntil: 'load' });
    if (process.env.CSS) await p.addStyleTag({ content: process.env.CSS });
    await p.waitForTimeout(2000);
    for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 1200); await p.waitForTimeout(40); }
    await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
    // Capture each Scene's variables by switching once through them.
    const sets = [];
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) {
      await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(700);
      sets.push(await p.evaluate(() => { const r = document.querySelector('.experience'); const o = {}; for (const n of r.style) if (n.startsWith('--')) o[n] = r.style.getPropertyValue(n); return o; }));
    }
    const t = await p.evaluate(async (sets) => {
      const r = document.querySelector('.experience'); const out = [];
      for (let i = 0; i < 24; i++) {
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 30)));
        const v = sets[i % sets.length];
        const t0 = performance.now();
        for (const k in v) r.style.setProperty(k, v[k]);
        void document.body.offsetHeight; getComputedStyle(document.body).color;
        out.push(performance.now() - t0);
      }
      out.sort((a, b) => a - b);
      return { median: +out[12].toFixed(1), max: +out[23].toFixed(1), elements: document.querySelectorAll('*').length };
    }, sets);
    console.log(B, process.env.LABEL || '', JSON.stringify(t));
    await c.close();
  }
  await b.close();
})();

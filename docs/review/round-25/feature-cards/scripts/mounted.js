// Is "More than a taskbar" mounted while the switch test runs (page at the top, after Alt+1..7)?
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto('http://localhost:3419/?glassdebug&glassguard=off', { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
  const r = await p.evaluate(() => ({ cards: document.querySelectorAll('#more .mtt-art').length, running: document.querySelectorAll('#more [data-mtt-run]').length, stepped: document.querySelectorAll('#more [data-mtt-step]').length, scrollY }));
  console.log(JSON.stringify(r));
  await b.close();
})();

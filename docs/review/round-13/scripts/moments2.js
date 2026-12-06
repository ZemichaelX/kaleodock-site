const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.goto('http://localhost:3202/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.keyboard.press(process.env.KEY || 'Alt+2'); await p.waitForTimeout(1500);
  for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(40); }
  await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
  const tabs = p.locator('[role=tablist][aria-label="Island moments"] [role=tab]');
  await tabs.first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(800);
  let n = 0;
  for (const label of ['Now playing', 'Focus timer', 'Charging', 'Timer done', 'Do Not Disturb', 'App launched']) {
    await tabs.filter({ hasText: label }).click(); await p.waitForTimeout(900);
    const panel = p.locator('[role=tabpanel]').filter({ has: p.locator('.demo-glass') }).first();
    await panel.screenshot({ path: `/tmp/claude-0/r13/ev/m-${n++}.png` });
  }
  const tile = p.locator('[role=tablist][aria-label="Island moments"]').locator('xpath=..');
  await tile.screenshot({ path: '/tmp/claude-0/r13/ev/moments-tile.png' });
  await b.close();
})();

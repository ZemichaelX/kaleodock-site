// The Island moments tile: the App launched moment, by click; Game is gone. Plus the Try it top pill and Scene previews for Game and Stream.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, opt] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', devices['iPhone 13']]]) {
    const c = await b.newContext(opt); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto('http://localhost:3202/?nogl=1', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(40); }
    await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
    const tabs = p.locator('[role=tablist][aria-label="Island moments"] [role=tab]');
    await tabs.first().scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
    const labels = await tabs.allInnerTexts();
    console.log(name, 'moments:', labels.join(' | '));
    await tabs.filter({ hasText: 'App launched' }).click(); await p.waitForTimeout(900);
    const pill = await p.evaluate(() => { const panel = document.querySelector('[role=tabpanel] .demo-glass')?.parentElement; const r = panel?.getBoundingClientRect(); const row = panel?.querySelector('span.absolute'); const kids = row ? [...row.children].map((k) => { const q = k.getBoundingClientRect(); return [k.textContent.trim() || k.tagName, Math.round(q.left - r.left), Math.round(r.right - q.right)]; }) : []; return { w: Math.round(r?.width || 0), kids, overflow: row ? row.scrollWidth - row.clientWidth : null }; });
    console.log(name, 'app launched pill:', JSON.stringify(pill));
    const tile = p.locator('[role=tablist][aria-label="Island moments"]').locator('xpath=..');
    await tile.screenshot({ path: `/tmp/claude-0/r13/ev/moments-${name}.png` });
    await c.close();
  }
  await b.close();
})();

// Round 14: the /widgets detail (side panel at 1440, bottom sheet at 390): open, close with X, Esc
// and a click on the dimmed page; focus returns to the card each time.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3202';
const results = [];
const check = (n, ok, i = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${i}`); };
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [size, opt] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', devices['iPhone 13']]]) {
    const c = await b.newContext(opt); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/widgets', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const card = p.locator('button.wpg-card').nth(2);
    await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
    const name = await card.getAttribute('aria-label');
    const open = async () => { await card.click(); await p.waitForTimeout(800); return p.locator('[role=dialog].wpg-sheet').isVisible(); };
    const closed = async () => { await p.waitForTimeout(800); return !(await p.locator('[role=dialog].wpg-sheet').isVisible().catch(() => false)); };
    const focusBack = () => p.evaluate((n) => document.activeElement?.getAttribute('aria-label') === n, name);
    check(`${size} opens`, await open(), name);
    const box = await p.locator('[role=dialog].wpg-sheet').boundingBox();
    check(`${size} ${size === '390' ? 'bottom sheet' : 'side panel'}`, size === '390' ? box.y > 40 && Math.abs(box.y + box.height - opt.viewport.height) < 2 : box.x > 700, JSON.stringify(box));
    if (size === '390') check('390 grab handle', await p.locator('.wpg-sheet [class*=handle], .wpg-sheet [class*=grab]').count() > 0);
    await p.locator('[role=dialog] button[aria-label=Close]').click();
    check(`${size} X closes`, await closed()); check(`${size} focus back after X`, await focusBack());
    await open(); await p.keyboard.press('Escape');
    check(`${size} Esc closes`, await closed()); check(`${size} focus back after Esc`, await focusBack());
    await open(); await p.mouse.click(size === '390' ? 195 : 200, size === '390' ? 60 : 450);
    check(`${size} outside click closes`, await closed()); check(`${size} focus back after outside click`, await focusBack());
    check(`${size} no page errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await c.close();
  }
  console.log(`${results.filter(Boolean).length}/${results.length} pass`);
  await b.close();
})();

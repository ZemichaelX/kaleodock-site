// Screenshots of the hero, pricing and footer at a size, for a first look.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3202';
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, opt] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', devices['iPhone 13']]]) {
    const c = await b.newContext(opt); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.route('**/app.loops.so/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' }));
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await p.screenshot({ path: `/tmp/claude-0/r13/ev/look-hero-${name}.png` });
    await p.mouse.wheel(0, 400); await p.waitForTimeout(300);
    await p.evaluate(() => import('/_next/static/chunks/x.js').catch(() => {}));
    for (let i = 0; i < 80; i++) { await p.mouse.wheel(0, 600); await p.waitForTimeout(40); }
    await p.waitForTimeout(1200);
    const pr = p.locator('#pricing .pricing-panel'); await pr.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
    await pr.screenshot({ path: `/tmp/claude-0/r13/ev/look-pricing-${name}.png` });
    const ft = p.locator('.footer-panel'); await ft.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
    await ft.screenshot({ path: `/tmp/claude-0/r13/ev/look-footer-${name}.png` });
    await c.close();
  }
  await b.close();
})();

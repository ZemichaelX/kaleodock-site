// Checkout round, a preview-mode build (sandbox): without ?checkout=1 the site is pre-launch;
// with it the buy buttons show; Paddle loads only on the first Buy click, after the server names the price.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3220', OUT = process.env.OUT || '/tmp/claude-0/ck';
require('fs').mkdirSync(OUT, { recursive: true });
const results = []; const check = (n, ok, i = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${i}`); };
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (path, w = 1440, h = 900) => {
    const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage();
    const reqs = []; p.on('request', (r) => reqs.push(r.url()));
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(2500); return { c, p, reqs };
  };
  { const { c, p, reqs } = await open('/');
    check('preview without ?checkout=1: pre-launch (launch email, no Buy)', (await p.getByRole('link', { name: /Buy Kaleo Dock/ }).count()) === 0 && (await p.locator('[data-launch-form="hero"]').count()) === 1);
    check('no Paddle request on load', !reqs.some((u) => /paddle/i.test(u)));
    await c.close(); }
  { const { c, p, reqs } = await open('/?checkout=1');
    const buy = p.getByRole('link', { name: /Buy Kaleo Dock/ }).first();
    check('preview with ?checkout=1: Buy and Download free trial in the hero', (await buy.count()) === 1 && (await p.getByRole('link', { name: /Download free trial/ }).count()) >= 1);
    check('the hero price chip reads Launch price $6.99', /Launch price\s*\$6\.99/.test(await buy.innerText()), (await buy.innerText()).replace(/\s+/g, ' '));
    await p.screenshot({ path: `${OUT}/hero-checkout-1440.png` });
    for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 900); await p.waitForTimeout(40); }
    await p.waitForTimeout(1200);
    check('still no Paddle request after a full scroll', !reqs.some((u) => /paddle/i.test(u)));
    await p.locator('#pricing').scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
    await p.locator('#pricing').screenshot({ path: `${OUT}/pricing-checkout-1440.png` });
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
    const before = reqs.length;
    await buy.click(); await p.waitForTimeout(3000);
    const after = reqs.slice(before);
    check('first Buy click asks the server for the price', after.some((u) => u.includes('/api/checkout/price')));
    check('then requests Paddle.js (blocked in this container)', after.some((u) => /cdn\.paddle\.com\/paddle\/v2\/paddle\.js/.test(u)), after.filter((u) => /paddle/.test(u)).join(' '));
    await c.close(); }
  { const { c, p } = await open('/thanks?checkout=1');
    check('/thanks: the key is on its way, with a Download button', /on its way/.test(await p.locator('main').innerText()) && (await p.getByRole('link', { name: 'Download Kaleo Dock' }).count()) === 1);
    await p.screenshot({ path: `${OUT}/thanks-1440.png`, fullPage: true }); await c.close(); }
  { const { c, p } = await open('/thanks?checkout=1', 390, 844);
    await p.screenshot({ path: `${OUT}/thanks-390.png`, fullPage: true }); await c.close(); }
  { const { c, p } = await open('/privacy');
    check('/privacy on preview: says what activation stores, and Loops', /hash\) of that device ID/.test(await p.locator('main').innerText()) && /through Loops/.test(await p.locator('main').innerText()));
    await c.close(); }
  console.log(`${results.filter(Boolean).length}/${results.length} pass`);
  await b.close();
})();

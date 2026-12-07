// Checkout round: production with LAUNCHED false is unchanged. Main and this branch, both built
// with VERCEL_ENV=production: the same visible text on every page (numbers masked: clocks tick),
// no request to Paddle on load, a full scroll, or a click on the launch buttons, and ?checkout=1 does nothing.
const { chromium } = require('playwright');
const MAIN = process.env.MAIN || 'http://localhost:3204', NEW = process.env.NEW || 'http://localhost:3221';
const PAGES = ['/', '/widgets', '/wallpapers', '/terms', '/privacy', '/refund', '/thanks'];
const results = []; const check = (n, ok, i = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${i}`); };
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const visit = async (base, path) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    const paddle = []; p.on('request', (r) => { if (/paddle/i.test(r.url())) paddle.push(r.url()); });
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(base + path, { waitUntil: 'load' }); await p.waitForTimeout(2000);
    for (let i = 0; i < 50; i++) { await p.mouse.wheel(0, 900); await p.waitForTimeout(40); }
    await p.waitForTimeout(1500);
    const text = (await p.evaluate(() => document.body.innerText)).replace(/\d/g, '#').replace(/\s+/g, ' ').trim();
    await c.close(); return { text, paddle };
  };
  for (const path of PAGES) {
    const [a, n] = [await visit(MAIN, path), await visit(NEW, path)];
    let at = 0; while (at < a.text.length && a.text[at] === n.text[at]) at++;
    check(`${path}: same visible text as main`, a.text === n.text, a.text === n.text ? `${n.text.length} chars` : `differs at ${at}: main "${a.text.slice(at - 40, at + 80)}" / new "${n.text.slice(at - 40, at + 80)}"`);
    check(`${path}: Paddle not loaded (load + full scroll)`, n.paddle.length === 0, n.paddle.slice(0, 2).join(' '));
  }
  // ?checkout=1 in production: no effect.
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
  const paddle = []; p.on('request', (r) => { if (/paddle|\/api\/checkout/i.test(r.url())) paddle.push(r.url()); });
  await p.goto(NEW + '/?checkout=1', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  const btn = await p.locator('header').getByRole('button', { name: 'Get the launch email' }).count();
  const buy = await p.getByRole('link', { name: /Buy Kaleo Dock/ }).count();
  check('production /?checkout=1: still "Get the launch email", no Buy', btn === 1 && buy === 0, `launch buttons ${btn}, buy ${buy}`);
  await p.locator('header').getByRole('button', { name: 'Get the launch email' }).click(); await p.waitForTimeout(1500);
  check('production: clicking the launch button loads nothing from Paddle', paddle.length === 0, paddle.join(' '));
  check('production: the price API is closed (404)', (await p.evaluate(() => fetch('/api/checkout/price').then((r) => r.status))) === 404);
  console.log(`${results.filter(Boolean).length}/${results.length} pass`);
  await b.close();
})();

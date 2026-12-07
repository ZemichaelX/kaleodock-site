// The new price, where it renders: every page's text and meta, the Pricing line, the FAQ answer, the footer band, the signup helper, the Terms box and section.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const res = []; const check = (n, ok, info = '') => { res.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${info}`); };
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  for (const path of ['/', '/terms', '/privacy', '/refund', '/widgets', '/wallpapers', '/thanks']) {
    await p.goto('http://localhost:3202' + path, { waitUntil: 'load' }); await p.waitForTimeout(800);
    if (path === '/') { for (let i = 0; i < 70; i++) { await p.mouse.wheel(0, 600); await p.waitForTimeout(30); } await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 }); }
    const html = await p.content();
    check(`${path}: no old regular price in the page (text, meta, scripts' output)`, !/12[.,]99/.test(html), (html.match(/.{40}12[.,]99.{20}/) || [''])[0]);
  }
  await p.goto('http://localhost:3202/', { waitUntil: 'load' }); await p.waitForTimeout(800);
  check('meta description', (await p.locator('meta[name=description]').getAttribute('content')).endsWith('$6.99 for the first 14 days after launch, then $9.99.'), await p.locator('meta[name=description]').getAttribute('content'));
  check('og:description', /then \$9\.99/.test((await p.locator('meta[property="og:description"]').getAttribute('content').catch(() => '')) || ''), await p.locator('meta[property="og:description"]').getAttribute('content').catch(() => 'none'));
  check('hero signup helper', (await p.locator('[data-launch-form="hero"] .ls-msg').innerText()) === 'One email when it’s out, with the $6.99 launch price. No spam.');
  for (let i = 0; i < 70; i++) { await p.mouse.wheel(0, 600); await p.waitForTimeout(30); }
  await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
  const pricing = await p.locator('#pricing .pricing-panel').innerText();
  check('Pricing: $6.99 and "For the first 14 days after launch, then $9.99."', /\$6\.99/.test(pricing) && pricing.includes('For the first 14 days after launch, then $9.99.'));
  await p.locator('#pricing .pricing-panel').scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await p.locator('#pricing .pricing-panel').screenshot({ path: '/tmp/claude-0/r13/ev/price-pricing.png' });
  const faq = p.getByRole('button', { name: 'What does it cost?' });
  await faq.scrollIntoViewIfNeeded(); await faq.click(); await p.waitForTimeout(700);
  check('FAQ: What does it cost?', (await p.locator('#faq').innerText()).includes('$6.99 for the first 14 days after launch, then $9.99. You pay once, tax included.'));
  await p.locator('#faq').screenshot({ path: '/tmp/claude-0/r13/ev/price-faq.png' }).catch(() => {});
  const band = await p.locator('.footer-panel').innerText();
  check('footer band', band.includes('Every feature free for 7 days, no account. $6.99 for the first 14 days after launch, then $9.99.'));
  await p.locator('.footer-panel').screenshot({ path: '/tmp/claude-0/r13/ev/price-footer.png' });
  await p.goto('http://localhost:3202/terms', { waitUntil: 'load' }); await p.waitForTimeout(800);
  const terms = await p.locator('main').innerText();
  check('Terms: last updated 7 December 2026', /7 December 2026/.test(terms));
  check('Terms "In plain words": $6.99 for the first 14 days after launch, then $9.99, paid once', terms.includes('$6.99 for the first 14 days after launch, then $9.99, paid once'));
  check('Terms price section: launch price $6.99 for the first 14 days after launch; $9.99 after that', terms.includes('launch price $6.99 for the first 14 days after launch; $9.99 after that'));
  await p.screenshot({ path: '/tmp/claude-0/r13/ev/price-terms.png' });
  console.log(`${res.filter(Boolean).length}/${res.length} pass`);
  await b.close();
})();

// Round 14 (from round 13 item 1): the launch email signup, by real input in headed Chromium.
// Every request to app.loops.so is intercepted here (nothing reaches Loops).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const OUT = '/tmp/claude-0/r14/ev/signup'; fs.mkdirSync(OUT, { recursive: true });
const ENV = 'http://localhost:3202', NOENV = 'http://localhost:3206';
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function open(b, base, path = '/', opt = { viewport: { width: 1440, height: 900 } }, loops = { status: 200, body: '{"success":true}', delay: 0 }) {
  const c = await b.newContext(opt); const p = await c.newPage();
  const sent = []; const hosts = new Set(); const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('request', (r) => { const u = new URL(r.url()); if (!/^localhost/.test(u.host)) hosts.add(u.host); });
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.route('**/app.loops.so/**', async (r) => {
    sent.push({ method: r.request().method(), type: r.request().headers()['content-type'], body: r.request().postData() });
    if (loops.delay) await new Promise((res) => setTimeout(res, loops.delay));
    const s = typeof loops.status === 'function' ? loops.status(sent.length) : loops.status;
    await r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: s === 200 ? loops.body : '{"success":false,"message":"nope"}' });
  });
  await p.goto(base + path, { waitUntil: 'load' }); await p.waitForTimeout(1800);
  return { c, p, sent, hosts, errors };
}
const msgOf = (p, src) => p.locator(`[data-launch-form="${src}"] .ls-msg`).innerText();
const params = (b) => Object.fromEntries(new URLSearchParams(b || ''));

(async () => {
  const b = await chromium.launch({ headless: false, args: ARGS });

  // 1. Valid email in the hero: one form-encoded POST, success everywhere.
  { const { c, p, sent, errors } = await open(b, ENV);
    const f = p.locator('[data-launch-form="hero"]');
    await f.locator('input[name=email]').click(); await p.keyboard.type('reader@example.com', { delay: 20 });
    await p.screenshot({ path: `${OUT}/hero-focused-1440.png`, clip: await f.boundingBox().then((r) => ({ x: r.x - 30, y: r.y - 30, width: r.width + 60, height: r.height + 60 })) });
    // A raw mouse click (Playwright's click() scrolls the tilting card's button "into view" first, which no person does).
    const bb = await f.getByRole('button', { name: 'Notify me' }).boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 10 }); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(600);
    check('valid email: the page doesn\u2019t move', (await p.evaluate(() => scrollY)) === 0);
    const q = params(sent[0]?.body);
    check('valid email: one POST to the Loops URL', sent.length === 1 && sent[0].method === 'POST', `requests ${sent.length}`);
    check('valid email: form-encoded email, userGroup=waitlist, source=hero', /x-www-form-urlencoded/.test(sent[0]?.type || '') && q.email === 'reader@example.com' && q.userGroup === 'waitlist' && q.source === 'hero', JSON.stringify(q));
    const done = await p.locator('[data-launch-form="hero"] .ls-done').innerText().catch(() => '');
    check('valid email: success copy', done.includes("You’re on the list. We’ll email you once, at launch."), JSON.stringify(done));
    await p.screenshot({ path: `${OUT}/hero-success-1440.png` });
    check('valid email: no page errors', errors.length === 0, errors.join(' | '));
    await c.close(); }

  // 2. ?ref= and utm_source set the source; pricing and footer report their section.
  for (const [path, src, want] of [['/?ref=tiktok', 'hero', 'tiktok'], ['/?utm_source=x', 'hero', 'x'], ['/', 'pricing', 'pricing'], ['/terms', 'footer', 'footer']]) {
    const { c, p, sent } = await open(b, ENV, path);
    const f = p.locator(`[data-launch-form="${src}"]`);
    await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
    await f.locator('input[name=email]').click(); await p.keyboard.type('a@b.co'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    check(`source on ${path} (${src} form) is "${want}"`, params(sent[0]?.body).source === want, sent[0]?.body);
    await c.close();
  }

  // 3. Invalid and empty: no request, a clear message, aria-invalid.
  { const { c, p, sent } = await open(b, ENV);
    const f = p.locator('[data-launch-form="hero"]'); const i = f.locator('input[name=email]');
    await f.getByRole('button', { name: 'Notify me' }).click(); await p.waitForTimeout(300);
    check('empty: no request, says so, field flagged', sent.length === 0 && (await msgOf(p, 'hero')).startsWith('Enter your email') && (await i.getAttribute('aria-invalid')) === 'true', await msgOf(p, 'hero'));
    check('empty: focus goes back to the field', await i.evaluate((e) => e === document.activeElement));
    for (const bad of ['name@', 'name@example', 'name example.com', '@example.com', 'a@b.c']) {
      await i.fill(''); await i.type(bad); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
      check(`invalid "${bad}": no request, message shown`, sent.length === 0 && (await msgOf(p, 'hero')).startsWith('That doesn’t look like an email'), await msgOf(p, 'hero'));
    }
    await p.screenshot({ path: `${OUT}/hero-invalid-1440.png` });
    await i.type('x'); await p.waitForTimeout(150);
    check('typing again clears the alert', (await i.getAttribute('aria-invalid')) === null && (await msgOf(p, 'hero')).startsWith('One email'), await msgOf(p, 'hero'));
    await c.close(); }

  // 4. Double submit: a slow reply; three presses send one request, the button is disabled meanwhile.
  { const { c, p, sent } = await open(b, ENV, '/', undefined, { status: 200, body: '{"success":true}', delay: 1500 });
    const f = p.locator('[data-launch-form="hero"]'); const btn = f.locator('button[type=submit]');
    await f.locator('input[name=email]').fill('fast@example.com');
    await btn.click(); await p.waitForTimeout(100);
    const disabled = await btn.isDisabled(); const label = await btn.innerText();
    await btn.click({ force: true }).catch(() => {}); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    await p.evaluate(() => document.querySelector('[data-launch-form="hero"]').requestSubmit());
    await p.waitForTimeout(2000);
    check('double submit: button disabled and reads Sending while sending', disabled && label === 'Sending', `${disabled} "${label}"`);
    check('double submit: one request only', sent.length === 1, `requests ${sent.length}`);
    await c.close(); }

  // 5. Error from Loops, then a retry that works.
  { const { c, p, sent } = await open(b, ENV, '/', undefined, { status: (n) => (n === 1 ? 500 : 200), body: '{"success":true}' });
    const f = p.locator('[data-launch-form="hero"]');
    await f.locator('input[name=email]').fill('retry@example.com'); await f.locator('button[type=submit]').click(); await p.waitForTimeout(700);
    check('server error: error copy, field kept', (await msgOf(p, 'hero')) === 'That didn’t go through. Try again in a moment.' && (await f.locator('input[name=email]').inputValue()) === 'retry@example.com', await msgOf(p, 'hero'));
    await p.screenshot({ path: `${OUT}/hero-error-1440.png` });
    await f.locator('button[type=submit]').click(); await p.waitForTimeout(700);
    check('retry after an error succeeds', sent.length === 2 && (await p.locator('[data-launch-form="hero"] .ls-done').count()) === 1, `requests ${sent.length}`);
    await c.close(); }
  { const { c, p } = await open(b, ENV, '/', undefined, { status: 200, body: '{"success":false,"message":"Invalid email"}' });
    const f = p.locator('[data-launch-form="hero"]');
    await f.locator('input[name=email]').fill('x@example.com'); await f.locator('button[type=submit]').click(); await p.waitForTimeout(700);
    check('Loops says success:false: error copy', (await msgOf(p, 'hero')).startsWith('That didn’t go through'), await msgOf(p, 'hero'));
    await c.close(); }
  { const { c, p } = await open(b, ENV);
    await p.route('**/app.loops.so/**', (r) => r.abort('internetdisconnected'));
    const f = p.locator('[data-launch-form="hero"]');
    await f.locator('input[name=email]').fill('x@example.com'); await f.locator('button[type=submit]').click(); await p.waitForTimeout(700);
    check('network down: error copy', (await msgOf(p, 'hero')).startsWith('That didn’t go through'), await msgOf(p, 'hero'));
    await c.close(); }

  // 6. Honeypot: a bot fills it; nothing is sent.
  { const { c, p, sent } = await open(b, ENV);
    const hp = p.locator('[data-launch-form="hero"] input[name=website]');
    check('honeypot: off screen, out of tab order, hidden from AT', (await hp.getAttribute('tabindex')) === '-1' && (await hp.evaluate((e) => e.closest('[aria-hidden="true"]') !== null && e.getBoundingClientRect().right < 0)));
    await hp.fill('spam.example', { force: true });
    await p.locator('[data-launch-form="hero"] input[name=email]').fill('bot@example.com'); await p.locator('[data-launch-form="hero"] button[type=submit]').click(); await p.waitForTimeout(500);
    check('honeypot filled: no request', sent.length === 0, `requests ${sent.length}`);
    await c.close(); }

  // 7. Keyboard: Tab reaches the field, the Scene accent ring shows.
  { const { c, p } = await open(b, ENV);
    const i = p.locator('[data-launch-form="hero"] input[name=email]');
    await i.focus();
    const st = await i.evaluate((e) => { const s = getComputedStyle(e); return { outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, accent: getComputedStyle(document.querySelector('.experience')).getPropertyValue('--accent').trim() }; });
    check('focus ring: 2px solid in the Scene accent', /solid 2px/.test(st.outline), `${st.outline} (accent ${st.accent})`);
    await p.keyboard.press('Alt+5'); await p.waitForTimeout(1500); await i.focus();
    const st2 = await i.evaluate((e) => getComputedStyle(e).outlineColor);
    check('focus ring follows the Scene (Night)', st2 !== st.outline.split(' ').slice(2).join(' '), `${st2}`);
    await c.close(); }

  // 8. The buttons that lead to it: nav (hero form on screen), nav after scrolling (pricing), setup CTA, /terms (footer).
  { const { c, p } = await open(b, ENV);
    await p.locator('header').getByRole('button', { name: 'Get the launch email' }).click(); await p.waitForTimeout(400);
    check('nav button at the top focuses the hero field', await p.evaluate(() => document.activeElement?.closest('[data-launch-form]')?.dataset.launchForm) === 'hero');
    for (let k = 0; k < 30; k++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(40); }
    await p.waitForTimeout(800);
    await p.locator('header').getByRole('button', { name: 'Get the launch email' }).click(); await p.waitForTimeout(2200);
    const at = await p.evaluate(() => { const f = document.activeElement?.closest('[data-launch-form]'); const r = f?.getBoundingClientRect(); return { form: f?.dataset.launchForm, inView: !!r && r.top >= 0 && r.bottom <= innerHeight }; });
    check('nav button further down brings Pricing’s form into view and focuses it', at.form === 'pricing' && at.inView, JSON.stringify(at));
    await p.locator('#setup').scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
    await p.locator('#setup').getByRole('button', { name: 'Get the launch email' }).click(); await p.waitForTimeout(2200);
    const su = await p.evaluate(() => { const f = document.activeElement?.closest('[data-launch-form]'); const r = f?.getBoundingClientRect(); return { form: f?.dataset.launchForm, inView: !!r && r.top >= 0 && r.bottom <= innerHeight, y: Math.round(scrollY) }; });
    check('Set up in a minute button scrolls back to the hero form and focuses it (handoff section 4)', su.form === 'hero' && su.inView, JSON.stringify(su));
    await c.close(); }
  { const { c, p } = await open(b, ENV, '/terms');
    await p.locator('header').getByRole('button', { name: 'Get the launch email' }).click(); await p.waitForTimeout(2200);
    check('on /terms the nav button focuses the footer form', await p.evaluate(() => document.activeElement?.closest('[data-launch-form]')?.dataset.launchForm) === 'footer');
    await c.close(); }

  // 9. 390 wide: the hero form fits, nothing overflows, submit works; phone menu button.
  { const { c, p, sent } = await open(b, ENV, '/', devices['iPhone 13']);
    const f = p.locator('[data-launch-form="hero"]'); const box = await f.boundingBox();
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check('390: hero form inside the screen, no horizontal overflow', box && box.x >= 0 && box.x + box.width <= 390 && ov <= 0, `x ${Math.round(box?.x)} w ${Math.round(box?.width)} overflow ${ov}`);
    await f.locator('input[name=email]').tap(); await p.keyboard.type('phone@example.com'); await f.locator('button[type=submit]').tap(); await p.waitForTimeout(700);
    check('390: submit by tap works', sent.length === 1 && (await f.locator('.ls-done').count()) === 1);
    await p.screenshot({ path: `${OUT}/hero-success-390.png` });
    await c.close(); }
  { const { c, p } = await open(b, ENV, '/', devices['iPhone 13']);
    // On phones the nav stays out of the way over the hero; it comes in once the page scrolls.
    await p.evaluate(() => scrollTo(0, 1400)); await p.waitForTimeout(900);
    await p.getByRole('button', { name: 'Open the menu' }).tap(); await p.waitForTimeout(400);
    await p.screenshot({ path: `${OUT}/menu-390.png` });
    await p.locator('.menu-sheet').getByRole('button', { name: 'Get the launch email' }).tap(); await p.waitForTimeout(2200);
    const mf = await p.evaluate(() => document.activeElement?.closest('[data-launch-form]')?.dataset.launchForm);
    check('390: menu button leads to Pricing\u2019s form', mf === 'pricing', String(mf));
    await c.close(); }

  // 10. No analytics: the only third-party hosts are the weather and, on submit, Loops.
  { const { c, p, hosts } = await open(b, ENV);
    for (let k = 0; k < 60; k++) { await p.mouse.wheel(0, 600); await p.waitForTimeout(40); }
    await p.waitForTimeout(1500);
    const f = p.locator('[data-launch-form="pricing"]'); await f.scrollIntoViewIfNeeded();
    await f.locator('input[name=email]').fill('a@b.co'); await f.locator('button[type=submit]').click(); await p.waitForTimeout(600);
    const other = [...hosts].filter((h) => h !== 'api.open-meteo.com' && h !== 'app.loops.so');
    check('no analytics or tracking: no other third-party requests on a full scroll and a signup', other.length === 0, `hosts: ${[...hosts].join(', ')}`);
    const scripts = await p.evaluate(() => [...document.scripts].map((s) => s.src).filter((s) => s && !s.startsWith(location.origin)));
    check('no third-party script tags', scripts.length === 0, scripts.join(', '));
    await c.close(); }

  // 11. Missing env var: no form, no buttons leading to it, nothing broken.
  for (const path of ['/', '/terms']) {
    const { c, p, errors } = await open(b, NOENV, path);
    for (let k = 0; k < 60; k++) { await p.mouse.wheel(0, 600); await p.waitForTimeout(40); }
    await p.waitForTimeout(1200);
    const forms = await p.locator('[data-launch-form]').count();
    const btns = await p.getByRole('button', { name: 'Get the launch email' }).count();
    const buy = await p.getByText(/Buy Kaleo Dock|Download free trial/).count();
    check(`no env var ${path}: no form and no launch buttons`, forms === 0 && btns === 0, `forms ${forms}, buttons ${btns}, buy/trial ${buy}`);
    check(`no env var ${path}: no page errors`, errors.length === 0, errors.join(' | '));
    if (path === '/') { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/noenv-hero-1440.png` }); }
    await c.close();
  }

  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} pass`);
  await b.close();
})();

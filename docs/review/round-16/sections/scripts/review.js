// Round 16 review shots: "More than a taskbar" and the footer. JPEG into OUT.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const OUT = process.argv[2];
const BASE = 'http://localhost:3383';
fs.mkdirSync(OUT, { recursive: true });
const HIDE = '.topnav,.back-to-top,.kd-sbar{visibility:hidden!important}';
const SIZES = [
  ['1440', { viewport: { width: 1440, height: 900 } }],
  ['1920', { viewport: { width: 1920, height: 1080 } }],
  ['1366', { viewport: { width: 1366, height: 768 } }],
  ['390', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }],
];
const log = [];
const note = (s) => { log.push(s); console.log(s); };

async function shootEl(p, sel, path) {
  const box = await p.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: 0, y: Math.round(r.top + scrollY), width: innerWidth, height: Math.round(r.height) }; }, sel);
  await p.screenshot({ path, type: 'jpeg', quality: 82, fullPage: true, clip: box });
  return box;
}

async function toScene(p, k, narrow) {
  await p.keyboard.press(`Alt+${k}`);
  await p.waitForTimeout(1200);
  let id = await p.evaluate(() => document.documentElement.dataset.scene);
  if (narrow && k === 5 && id !== 'night') {
    // Phones have no hotkeys: pick Night from the Scene picker above.
    const btn = p.locator('button', { hasText: /^\s*Night/ }).first();
    await btn.scrollIntoViewIfNeeded(); await btn.click(); await p.waitForTimeout(1200);
    id = await p.evaluate(() => document.documentElement.dataset.scene);
  }
  return id;
}

(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [size, opt] of SIZES) {
    for (const k of [0, 5]) {
      const c = await b.newContext(opt); const p = await c.newPage();
      const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
      await p.route('**/api.open-meteo.com/**', (r) => r.abort());
      await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
      const scene = await toScene(p, k, size === '390');
      await p.evaluate(() => { location.hash = 'more'; }); await p.waitForTimeout(3000);
      await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(300);
      const m = await p.evaluate(() => {
        const s = document.querySelector('section#more'); const r = s.getBoundingClientRect();
        const prev = s.previousElementSibling?.querySelector?.('section') || s.closest('div')?.previousElementSibling?.querySelector('section');
        const order = [...document.querySelectorAll('main section[id]')].map((e) => e.id);
        const clipped = [...s.querySelectorAll('.mtt-card h3, .mtt-card p')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
        return { h: Math.round(r.height), order: order.join(' > '), overflowX: document.documentElement.scrollWidth - innerWidth, clipped, cards: [...new Set([...s.querySelectorAll('.mtt-card')].map((c) => Math.round(c.getBoundingClientRect().width) + 'x' + Math.round(c.getBoundingClientRect().height)))].join(' ') };
      });
      await shootEl(p, 'section#more', `${OUT}/more-${size}-alt${k}.jpg`);
      note(`${size} Alt+${k} scene=${scene} h=${m.h} cards=${m.cards} overflowX=${m.overflowX} clipped=${JSON.stringify(m.clipped)} errors=${errors.length}`);
      if (size === '1440' && k === 0) note(`order: ${m.order}`);
      await c.close();
    }
  }
  // The seam with Useful every day, focusable elements in the section, and long tasks while scrolling through it.
  {
    const c = await b.newContext(SIZES[0][1]); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(2000);
    await p.evaluate(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask' }); });
    // Scroll by wheel from the top to past the widgets, the way a visitor would (sections mount as they come near).
    await p.mouse.move(700, 450);
    for (let i = 0; i < 70; i++) { await p.mouse.wheel(0, 200); await p.waitForTimeout(60); }
    await p.waitForTimeout(800);
    const lt = await p.evaluate(() => window.__lt);
    const at = await p.evaluate(() => { const s = document.querySelector('section#more'); return s ? Math.round(s.getBoundingClientRect().top + scrollY) : null; });
    const focusables = await p.evaluate(() => [...document.querySelectorAll('section#more a, section#more button, section#more input, section#more [tabindex]')].filter((e) => !e.closest('[inert]')).length);
    note(`scroll 0 to ${await p.evaluate(() => scrollY)} (section at ${at}): long tasks ${JSON.stringify(lt)} (swiftshader, no GPU); focusable in section outside inert: ${focusables}`);
    await p.addStyleTag({ content: HIDE });
    await p.evaluate(() => { const s = document.querySelector('section#more'); scrollTo(0, s.getBoundingClientRect().top + scrollY - 450); });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${OUT}/seam-everyday-more-1440.jpg`, type: 'jpeg', quality: 80 });
    await c.close();
  }
  // Glass style Solid at 1440 (the light pieces take light ink).
  {
    const c = await b.newContext(SIZES[0][1]); const p = await c.newPage();
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    await p.evaluate(() => { location.hash = 'styles'; }); await p.waitForTimeout(2500);
    const use = p.locator('#styles button', { hasText: /^Use$/ });
    const n = await use.count();
    if (n) { await use.nth(n - 1).click(); await p.waitForTimeout(800); }
    const style = await p.evaluate(() => document.querySelector('.experience')?.dataset.style);
    await p.evaluate(() => { location.hash = ''; location.hash = 'more'; }); await p.waitForTimeout(2000);
    await p.addStyleTag({ content: HIDE });
    await shootEl(p, 'section#more', `${OUT}/more-1440-solid.jpg`);
    note(`1440 glass style after picking the last "Use": ${style}`);
    await c.close();
  }
  // Footer on Home, /widgets and /terms at 1440 and 390.
  for (const [size, opt] of [SIZES[0], SIZES[3]]) {
    for (const [name, path] of [['home', '/'], ['widgets', '/widgets'], ['terms', '/terms']]) {
      const c = await b.newContext(opt); const p = await c.newPage();
      await p.route('**/api.open-meteo.com/**', (r) => r.abort());
      await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(1500);
      await p.evaluate(() => document.querySelector('footer.site-footer')?.scrollIntoView()); await p.waitForTimeout(1200);
      await p.addStyleTag({ content: HIDE });
      const f = await p.evaluate(() => {
        const ft = document.querySelector('footer.site-footer');
        const links = [...ft.querySelectorAll('.kd-foot-mark')].map((a) => ({ href: a.getAttribute('href'), label: a.getAttribute('aria-label'), r: a.getBoundingClientRect() }));
        const handle = ft.querySelector('.kd-foot-handle'); const hs = handle && getComputedStyle(handle);
        const row = ft.querySelector('.kd-foot-marks').getBoundingClientRect();
        const wrap = ft.querySelector('.kd-foot-in').getBoundingClientRect();
        return { handles: ft.querySelectorAll('.kd-foot-handle').length, text: handle?.textContent, font: hs && `${hs.fontFamily.split(',')[0]} ${hs.fontWeight} ${hs.fontSize}/${hs.lineHeight}`, links: links.map((l) => l.href).join(' '), labels: links.map((l) => l.label).join(' | '), oneRow: new Set(links.map((l) => Math.round(l.r.top))).size === 1, rowRight: Math.round(row.right), innerRight: Math.round(wrap.right), vw: innerWidth };
      });
      await shootEl(p, 'footer.site-footer', `${OUT}/footer-${name}-${size}.jpg`);
      note(`footer ${name} ${size}: ${JSON.stringify(f)}`);
      await c.close();
    }
  }
  fs.writeFileSync(`${OUT}/checks.txt`, log.join('\n') + '\n');
  await b.close();
})();

// Screenshots of the sections that show Scene wallpapers: Scene cards and desk (moods), Try it, Everyday, glass styles, widgets teaser, /widgets.
const { chromium } = require('playwright');
const OUT = process.env.OUT; const PORT = process.env.PORT; const L = process.env.LABEL || 'after';
(async () => {
  const b = await chromium.launch();
  for (const [vp, opts] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const p = await (await b.newContext({ ...opts, reducedMotion: 'reduce' })).newPage();
    await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
    await p.waitForTimeout(1500);
    const h = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 600) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(250); }
    await p.waitForTimeout(800);
    for (const [name, sel] of [['scenes-cards', '.md-card-li'], ['scenes-desk', '.md-frame'], ['tryit', '[role=tabpanel][aria-label^="Kaleo Dock desk"]'], ['everyday', '#everyday, section:has(.ev-well), [class*="ev-"]'], ['styles', '#styles'], ['widgets-teaser', '.wteaser-desk']]) {
      const el = p.locator(sel).first();
      if (!(await el.count())) { console.log('missing', name); continue; }
      await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
      const target = name === 'scenes-cards' ? p.locator('.md-card-li').first().locator('xpath=..') : el;
      await target.screenshot({ path: `${OUT}/${L}-${vp}-${name}.jpg`, type: 'jpeg', quality: 72 }).catch((e) => console.log('fail', name, e.message.slice(0, 80)));
    }
    await p.goto(`http://localhost:${PORT}/widgets`, { waitUntil: 'load' }); await p.waitForTimeout(2000);
    await p.screenshot({ path: `${OUT}/${L}-${vp}-widgets-page.jpg`, type: 'jpeg', quality: 72 });
    await p.context().close();
  }
  await b.close();
  console.log('done');
})();

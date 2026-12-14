// Round 25d lane E: every horizontal scroller, at rest, shows whole items only, a fade and a
// chevron at an edge with more. Also lists any element that scrolls sideways outside ScrollRow.
// node scrollers.js [base]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:3425';
const OUT = __dirname + '/../pages';
const SIZES = [[1366, 768], [1536, 816], [1920, 1080], [390, 844]];
const ROUTES = ['/', '/widgets', '/wallpapers'];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fails = 0;
  for (const [w, h] of SIZES)
    for (const route of ROUTES) {
      const p = await b.newPage({ viewport: { width: w, height: h } });
      await p.goto(BASE + route + '?glassdebug&glassguard=off', { waitUntil: 'networkidle' });
      await p.waitForTimeout(800);
      // Mount the deferred sections (the tour's chapter tabs).
      const H = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < H; y += h) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(60); }
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(400);
      // Open the dock's wallpaper picker on the home page (its kinds row).
      if (route === '/') {
        const btn = p.locator('button[aria-label*="allpaper"]').first();
        if (await btn.count()) { await btn.click().catch(() => {}); await p.waitForTimeout(600); }
      }
      const n = await p.locator('.srow').count();
      for (let i = 0; i < n; i++) {
        const row = p.locator('.srow').nth(i);
        if (!(await row.isVisible())) continue;
        await row.scrollIntoViewIfNeeded().catch(() => {});
        await p.waitForTimeout(250);
        const r = await row.evaluate((w) => {
          const el = w.querySelector('.srow-row');
          const box = el.getBoundingClientRect();
          const kids = [...el.children].filter((c) => c.getBoundingClientRect().width > 0);
          const shown = kids.filter((c) => +getComputedStyle(c).opacity > 0.01 && !c.hasAttribute('data-srow-cut'));
          // An item shown but cut by the row's edge (or under a chevron).
          const start = w.hasAttribute('data-more-start'), end = w.hasAttribute('data-more-end');
          const bad = shown.filter((c) => { const q = c.getBoundingClientRect(); return q.right > box.right + 0.5 - (end ? 30 : 0) || q.left < box.left - 0.5 + (start ? 30 : 0); }).map((c) => c.textContent.trim().slice(0, 20));
          const chev = [...w.querySelectorAll('.srow-chev')].map((c) => ({ vis: getComputedStyle(c).visibility, label: c.getAttribute('aria-label') }));
          const mask = getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage;
          return { cls: el.className.split(' ').slice(0, 2).join(' '), items: kids.length, shown: shown.length, start, end, bad, chevNext: chev[1].vis, fade: end ? mask !== 'none' : null, overflow: el.scrollWidth > el.clientWidth + 1, last: shown.at(-1)?.textContent.trim().slice(0, 16) };
        });
        const ok = r.bad.length === 0 && (!r.end || (r.chevNext === 'visible' && r.fade));
        if (!ok) fails++;
        console.log(`${ok ? 'ok  ' : 'FAIL'} ${w}x${h} ${route} #${i} ${r.cls} items=${r.items} shown=${r.shown} more=${r.start ? 'S' : ''}${r.end ? 'E' : ''} last="${r.last}" bad=${JSON.stringify(r.bad)}`);
        if (r.overflow) {
          const bx = await row.boundingBox();
          await p.screenshot({ path: `${OUT}/scroller-${w}-${route === '/' ? 'home' : route.slice(1)}-${i}.png`, clip: { x: Math.max(0, bx.x - 8), y: Math.max(0, bx.y - 8), width: Math.min(w - Math.max(0, bx.x - 8), bx.width + 16), height: bx.height + 16 } });
        }
      }
      // Anything else that scrolls sideways?
      const other = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && e.getBoundingClientRect().width > 0 && !e.classList.contains('srow-row') && !e.closest('.dock-scroller'); }).map((e) => e.className.toString().slice(0, 50)));
      if (other.length) console.log(`  other scrollers ${w} ${route}:`, other);
      await p.close();
    }
  console.log('fails', fails);
  await b.close();
})();

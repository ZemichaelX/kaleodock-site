// Round 25d lane E: back to top never over a card or a control, and hidden while the closing
// call to action is on screen. Steps down each page a third of a screen at a time; at every
// stop where the button shows, probes 25 points over its box for a card (a box with its own
// fill, border, shadow, blur or picture, narrower than the screen) or a control.
// node btt.js [base]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:3425';
const OUT = __dirname + '/../pages';
const SIZES = [[1366, 768], [1536, 816], [1920, 1080], [390, 844]];
const ROUTES = ['/', '/widgets', '/wallpapers', '/docs', '/docs/install', '/changelog'];
(async () => {
  const b = await chromium.launch();
  let fails = 0, stops = 0, shownStops = 0;
  for (const [w, h] of SIZES)
    for (const route of ROUTES) {
      const p = await b.newPage({ viewport: { width: w, height: h } });
      await p.goto(BASE + route + '?glassguard=off', { waitUntil: 'networkidle' });
      const H = await p.evaluate(() => document.documentElement.scrollHeight);
      let shot = 0;
      for (let y = 0; y < H; y += Math.round(h / 3)) {
        await p.evaluate((y) => window.scrollTo(0, y), y);
        await p.waitForTimeout(140);
        stops++;
        const r = await p.evaluate(() => {
          const b = document.querySelector('[data-back-to-top]');
          const s = getComputedStyle(b);
          const shown = s.visibility === 'visible' && +s.opacity > 0.5;
          const band = document.querySelector('.cband-wrap');
          const br = band && band.getBoundingClientRect();
          const bandOn = br && br.top < innerHeight && br.bottom > 0;
          if (!shown) return { shown, bandOn };
          const q = b.getBoundingClientRect();
          const hits = new Set();
          for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
            const x = q.left + 4 + (i * (q.width - 8)) / 4, yy = q.top + 4 + (j * (q.height - 8)) / 4;
            // Inside the round button only.
            if (Math.hypot(x - (q.left + q.width / 2), yy - (q.top + q.height / 2)) > q.width / 2 - 2) continue;
            for (const e of document.elementsFromPoint(x, yy)) {
              if (e === b || b.contains(e) || e === document.body || e === document.documentElement) continue;
              const c = getComputedStyle(e), r = e.getBoundingClientRect();
              const m = c.backgroundColor.match(/[\d.]+/g); const a = m ? (m.length > 3 ? +m[3] : 1) : 0;
              const boxy = /^(IMG|CANVAS|VIDEO)$/.test(e.tagName) || a > 0.04 || c.backgroundImage !== 'none' || c.boxShadow !== 'none' || parseFloat(c.borderTopWidth) > 0 || (c.backdropFilter && c.backdropFilter !== 'none');
              const ctl = e.closest('a, button, input, select, textarea, [role=button], [role=tab], [role=radio], [role=slider]');
              if ((boxy && r.width <= innerWidth - 4 && c.position !== 'fixed') || ctl) hits.add((ctl ? 'control ' : 'card ') + e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
            }
          }
          return { shown, bandOn, hits: [...hits].slice(0, 4) };
        });
        if (r.shown) shownStops++;
        const bad = (r.shown && r.hits.length) || (r.shown && r.bandOn);
        if (bad) {
          fails++;
          console.log(`FAIL ${w}x${h} ${route} y=${y}: ${r.bandOn ? 'shown over the closing band ' : ''}${(r.hits || []).join(', ')}`);
          if (shot++ < 2) await p.screenshot({ path: `${OUT}/btt-fail-${w}-${route.replace(/\//g, '_')}-${y}.png` });
        }
      }
      await p.close();
    }
  console.log(`stops ${stops}, button shown at ${shownStops}, fails ${fails}`);
  await b.close();
})();

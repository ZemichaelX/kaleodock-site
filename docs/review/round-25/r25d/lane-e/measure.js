// Round 25d lane E: (1) the gap between sections on the home page (content to content), and
// (2) the Seven moods stage: Scene tabs plus the whole desk inside the screen under the nav.
// node measure.js [base]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:3425';
const OUT = __dirname + '/../pages';
const SIZES = [[1366, 768], [1536, 816], [1920, 1080], [390, 844]];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(BASE + '/?glassdebug&glassguard=off', { waitUntil: 'networkidle' });
    // Let deferred sections mount.
    for (let y = 0; y < 30000; y += h) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(60); }
    await p.waitForTimeout(600);
    const gaps = await p.evaluate(() => {
      const secs = [...document.querySelectorAll('main section[id], main > section, main [data-section] > section')].filter((s, i, a) => a.indexOf(s) === i && !s.parentElement.closest('section'));
      const content = (s) => {
        // The section's visible content: its descendants that draw text or a box, not the section itself.
        let top = Infinity, bottom = -Infinity;
        for (const e of s.querySelectorAll('h2, h3, p, li, button, img, [class*="card"], [class*="panel"], [class*="frame"]')) {
          const r = e.getBoundingClientRect();
          if (r.height < 2 || getComputedStyle(e).visibility === 'hidden') continue;
          top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom);
        }
        return { top: top + scrollY, bottom: bottom + scrollY };
      };
      const out = [];
      for (let i = 0; i + 1 < secs.length; i++) {
        const a = secs[i], c = secs[i + 1];
        const A = content(a), C = content(c);
        out.push({ pair: `${a.id || a.className.split(' ')[0]} > ${c.id || c.className.split(' ')[0]}`, gap: Math.round(C.top - A.bottom), padA: getComputedStyle(a).paddingBottom, padC: getComputedStyle(c).paddingTop });
      }
      return out;
    });
    console.log(`\n${w}x${h} section gaps (content bottom to next content top):`);
    for (const g of gaps) console.log(`  ${g.gap}px  ${g.pair}  (pb ${g.padA}, pt ${g.padC})`);
    // Pricing to FAQ shot.
    const pr = await p.$('#pricing');
    if (pr) {
      await p.evaluate(() => { const f = document.querySelector('#faq'); window.scrollTo(0, f.getBoundingClientRect().top + scrollY - innerHeight / 2); });
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${OUT}/pricing-faq-${w}.png` });
    }
    // Seven moods: put the stage's top on the nav's bottom, as an anchor would.
    const m = await p.evaluate(async () => {
      const stage = document.querySelector('.md-stage');
      const nav = document.querySelector('.topnav');
      const navB = nav ? nav.getBoundingClientRect().bottom : 0;
      window.scrollTo(0, stage.getBoundingClientRect().top + scrollY - navB);
      await new Promise((r) => setTimeout(r, 500));
      const s = stage.getBoundingClientRect();
      const cards = document.querySelector('.md-cards').getBoundingClientRect();
      const frame = document.querySelector('.md-frame').getBoundingClientRect();
      const dock = document.querySelector('.md-frame [class*="dock"]');
      const d = dock ? dock.getBoundingClientRect() : null;
      return { navB: Math.round(navB), stageTop: Math.round(s.top), cardsTop: Math.round(cards.top), frameTop: Math.round(frame.top), frameBottom: Math.round(frame.bottom), frameW: Math.round(frame.width), frameH: Math.round(frame.height), dockBottom: d && Math.round(d.bottom), vh: innerHeight, fits: cards.top >= navB - 1 && frame.bottom <= innerHeight };
    });
    console.log(`moods ${w}x${h}:`, JSON.stringify(m));
    await p.screenshot({ path: `${OUT}/moods-${w}x${h}.png` });
    await p.close();
  }
  await b.close();
})();

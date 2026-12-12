/* eslint-disable @typescript-eslint/no-require-imports */
// Round 25: the Scenes section ("Seven moods. One key.") as one stage.
// At each size: scrolls the stage into place (its top on the nav's bottom edge; before the
// rework, which had no stage, the Scene selector 12px below the nav), then measures
//   stage   - the stage's height against the viewport minus the nav (before: selector top to dock bottom)
//   sel     - the selector's top below the nav (px clear of the nav's bottom edge)
//   dock    - the desk dock's bottom, and how far it sits inside the viewport (vh - bottom)
//   overlap - header over the stage, selector over the desk, the footer line over the stage,
//             Scene buttons over each other, a Scene name cut off, the dock outside its desk
// and saves a viewport screenshot (deviceScaleFactor 1) to ../<OUT>/<w>x<h>.png.
// SCENES=1 also switches through the seven Scenes (clicking each Scene button) and checks, per
// Scene, that the dock sits inside the desk and the viewport and no widget runs into the dock.
// STRICT=1: the stage is never taller than the viewport minus the nav (equal unless the
// screen's width, not its height, limits the desk).
// Usage: PORT=3417 OUT=after [STRICT=1] [SCENES=1] [SIZES=1280x720,390x664] node measure.js
//        (OUT=before for the old layout)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const SIZES = process.env.SIZES
  ? process.env.SIZES.split(',').map((x) => x.split('x').map(Number))
  : [[1366, 768], [1440, 900], [1536, 816], [1920, 1080], [390, 844]];
(async () => {
  const port = process.env.PORT || 3417;
  const out = path.resolve(__dirname, '..', process.env.OUT || 'after');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  let fails = 0;
  for (const [w, h] of SIZES) {
    const phone = w < 640;
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (x) => x.abort());
    await p.goto(`http://localhost:${port}/?nogl=1&nolenis`, { waitUntil: 'load' });
    await p.waitForTimeout(1500);
    // Bring the section near so its desk chunk loads, then place the stage.
    await p.evaluate(() => document.getElementById('scenes').scrollIntoView({ block: 'start' }));
    await p.waitForSelector('#scenes .md-desk .kdock', { timeout: 20000 });
    const place = () =>
      p.evaluate(() => {
        const nav = document.querySelector('nav.topnav').getBoundingClientRect().bottom;
        const st = document.querySelector('#scenes .md-stage');
        const sel = document.querySelector('#scenes .md-cards');
        const top = st ? st.getBoundingClientRect().top - nav : sel.getBoundingClientRect().top - nav - 12;
        window.scrollTo(0, Math.round(window.scrollY + top));
      });
    await place();
    await p.waitForTimeout(1200);
    await place();
    await p.waitForTimeout(1500);
    const m = await p.evaluate(() => {
      const r = (el) => el && el.getBoundingClientRect();
      const vh = window.innerHeight;
      const vw = document.documentElement.clientWidth;
      const nav = r(document.querySelector('nav.topnav')).bottom;
      const root = document.getElementById('scenes');
      const stage = root.querySelector('.md-stage');
      const sel = r(root.querySelector('.md-cards'));
      const frame = r(root.querySelector('.md-frame'));
      const dock = r(root.querySelector('.md-desk .kdock'));
      const head = r(root.querySelector('.md-head'));
      const foot = r(root.querySelector('.md-foot'));
      const st = stage ? r(stage) : { top: sel.top, bottom: dock.bottom, height: dock.bottom - sel.top };
      const issues = [];
      if (head && head.bottom > st.top + 0.5) issues.push(`header over stage by ${Math.round(head.bottom - st.top)}`);
      if (sel.bottom > frame.top + 0.5) issues.push(`selector over desk by ${Math.round(sel.bottom - frame.top)}`);
      if (foot && foot.top < st.bottom - 0.5) issues.push(`footer over stage by ${Math.round(st.bottom - foot.top)}`);
      if (dock.bottom > frame.bottom + 0.5 || dock.left < frame.left - 0.5 || dock.right > frame.right + 0.5) issues.push('dock outside its desk');
      const btns = [...root.querySelectorAll('.md-cards button')].map(r);
      for (let i = 1; i < btns.length; i++) {
        const a = btns[i - 1];
        const z = btns[i];
        if (a.right > z.left + 0.5 && a.bottom > z.top + 0.5 && z.bottom > a.top + 0.5) issues.push(`Scene ${i} over Scene ${i + 1}`);
      }
      const scroller = root.querySelector('.md-cards');
      const scrolls = scroller.scrollWidth > scroller.clientWidth + 1;
      if (!scrolls)
        btns.forEach((x, i) => {
          if (x.left < -0.5 || x.right > vw + 0.5) issues.push(`Scene ${i + 1} off screen`);
        });
      root.querySelectorAll('.md-card-name').forEach((n) => {
        if (n.scrollWidth > n.clientWidth + 1) issues.push(`name cut: ${n.textContent}`);
      });
      return {
        nav: Math.round(nav),
        stageH: Math.round(st.height),
        target: Math.round(vh - nav),
        selTop: Math.round(sel.top - nav),
        frame: `${Math.round(frame.width)}x${Math.round(frame.height)}`,
        dockBottom: Math.round(dock.bottom),
        dockClear: Math.round(vh - dock.bottom),
        // Chips: the card's thumbnail is the 32px one (moods.css, below 824px of viewport height).
        mode: stage && root.querySelector('.md-card-img').getBoundingClientRect().height < 40 ? 'chips' : 'thumbnails',
        scrolls,
        issues,
      };
    });
    const ok = m.dockClear >= 0 && m.selTop >= 0 && !m.issues.length && (!process.env.STRICT || m.stageH <= m.target + 1);
    if (!ok) fails++;
    console.log(
      `${w}x${h}: stage ${m.stageH} (viewport - nav ${m.target}${m.stageH < m.target - 1 ? ', width-limited desk' : ''}), selector ${m.selTop}px below nav, ${m.mode}${m.scrolls ? ' (scrolls)' : ''}, desk ${m.frame}, dock bottom ${m.dockBottom} (${m.dockClear >= 0 ? `${m.dockClear}px inside` : `${-m.dockClear}px BELOW the viewport`}), ${m.issues.length ? 'ISSUES: ' + m.issues.join('; ') : 'no overlaps'}`,
    );
    await p.screenshot({ path: path.join(out, `${w}x${h}.png`) });
    if (process.env.SCENES) {
      const bad = [];
      for (let i = 0; i < 7; i++) {
        await p.locator('#scenes .md-cards button').nth(i).click();
        await p.waitForTimeout(1300);
        const r = await p.evaluate(() => {
          const root = document.getElementById('scenes');
          const frame = root.querySelector('.md-frame').getBoundingClientRect();
          const dock = root.querySelector('.md-desk .kdock').getBoundingClientRect();
          const ws = [...root.querySelectorAll('.md-desk .md-glass')].map((e) => e.getBoundingClientRect()).filter((x) => x.width);
          const low = Math.max(0, ...ws.map((x) => x.bottom));
          const nav = document.querySelector('nav.topnav').getBoundingClientRect().bottom;
          return { inFrame: dock.bottom <= frame.bottom + 0.5 && dock.left >= frame.left - 0.5 && dock.right <= frame.right + 0.5, inView: dock.bottom <= window.innerHeight + 0.5, gap: Math.round(dock.top - low), top: Math.round(frame.top - nav) };
        });
        const name = ['Focus', 'Game', 'Stream', 'Chill', 'Night', 'Code', 'Create'][i];
        if (!r.inFrame || !r.inView || r.gap < 0) bad.push(`${name} (dock ${r.inFrame ? '' : 'outside desk '}${r.inView ? '' : 'below viewport '}widgets-to-dock ${r.gap})`);
        else bad.push(`${name} ok (${r.gap})`);
      }
      if (bad.some((x) => !/ ok /.test(x))) fails++;
      console.log(`   Scenes, widgets-to-dock gap in px: ${bad.join(', ')}`);
    }
    await c.close();
  }
  await b.close();
  process.exitCode = fails ? 1 : 0;
})();

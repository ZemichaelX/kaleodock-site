// Round 16, hero desk cards: screenshots of the hero at 1440x900, 1920x1080, 1366x768 and 390
// for the Desktop, Game and Create Scenes, plus a crop of the desk cards, and a geometry log:
// each card's box, its leg ink, whether it is drawn on the WidgetFrame, and whether it
// overlaps the headline column, the Island, the nav, the glass switch, the Scene keys or the dock.
// Usage: PORT=3398 TAG=before|after xvfb-run -a node shots.js   (headed Chromium, SwiftShader WebGL)
// Q=?nogl=1 adds a query string (CSS glass). SIZES=1440x900,... narrows the run.
const { chromium } = require('playwright');
const path = require('path');

const PORT = process.env.PORT || 3398;
const TAG = process.env.TAG || 'after';
const Q = process.env.Q || '';
const OUT = path.resolve(__dirname, '..');
const SIZES = (process.env.SIZES || '1440x900,1920x1080,1366x768,390x844').split(',').map((s) => s.split('x').map(Number));
const SCENES = [[0, 'desktop'], [2, 'game'], [7, 'create']];

(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h] of SIZES) {
    for (const [k, name] of SCENES) {
      const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const p = await c.newPage();
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      await p.route('**/api.open-meteo.com/**', (r) => r.abort());
      await p.addInitScript(() => {
        try {
          sessionStorage.setItem('kd-scene-hint', '1');
          localStorage.setItem('kd-scene-hint', '1');
          sessionStorage.setItem('kd-toast-v1', '1');
        } catch {}
      });
      await p.goto(`http://localhost:${PORT}/${Q}`, { waitUntil: 'load' });
      await p.waitForTimeout(2400);
      if (k) {
        await p.keyboard.press(`Alt+${k}`);
        await p.waitForTimeout(1800);
      }
      await p.mouse.move(2, 2);
      await p.waitForTimeout(700);
      const info = await p.evaluate(() => {
        const box = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return r.width && r.height ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) } : null;
        };
        const hit = (a, z) => a && z && a.x < z.r && z.x < a.r && a.y < z.b && z.y < a.b;
        const others = {
          headline: box(document.querySelector('#top .hero-col')),
          island: box(document.querySelector('#top .isl')),
          nav: box(document.querySelector('.topnav')),
          tray: box(document.querySelector('#top .tray')),
          keys: box(document.querySelector('#top .hk-keys')),
          dock: box(document.querySelector('#top .kdock')),
        };
        const cards = [...document.querySelectorAll('#top .kit-w')].map((el) => {
          const bx = box(el);
          const over = Object.entries(others)
            .filter(([, o]) => hit(bx, o))
            .map(([n]) => n);
          return { label: el.getAttribute('aria-label'), box: bx, ink: el.dataset.legInk, mix: el.hasAttribute('data-leg-mix'), frame: !!el.querySelector(':scope > .wf'), overlaps: over };
        });
        return { scene: document.querySelector('.experience')?.dataset.scene, glass: document.documentElement.dataset.glass, cards, others };
      });
      console.log(`${TAG} ${w}x${h} ${name}`, JSON.stringify(info));
      const base = `${TAG}-${w}-${name}`;
      if (w < 768) {
        await p.evaluate(() => document.querySelector('#top .kit-w')?.scrollIntoView({ block: 'center' }));
        await p.waitForTimeout(800);
        await p.screenshot({ path: path.join(OUT, `${base}.jpg`), type: 'jpeg', quality: 80 });
        const r = await p.evaluate(() => {
          const e = document.querySelector('#top .kit-w')?.getBoundingClientRect();
          return e ? { x: e.left, y: e.top, width: e.width, height: e.height } : null;
        });
        if (r) await p.screenshot({ path: path.join(OUT, `${base}-card.png`), clip: { x: Math.max(0, r.x - 16), y: Math.max(0, r.y - 16), width: Math.min(w, r.width + 32), height: r.height + 32 } });
      } else {
        await p.screenshot({ path: path.join(OUT, `${base}.jpg`), type: 'jpeg', quality: 80 });
        const r = await p.evaluate(() => {
          const e = document.querySelector('#top .kit-desk')?.getBoundingClientRect();
          return e ? { x: e.left, y: e.top, width: e.width, height: e.height } : null;
        });
        if (r) {
          const x = Math.max(0, r.x - 16);
          await p.screenshot({ path: path.join(OUT, `${base}-desk.png`), clip: { x, y: Math.max(0, r.y - 16), width: Math.min(w - x, r.width + 32), height: r.height + 32 } });
        }
      }
      if (errors.length) console.log(`${TAG} ${w} ${name} ERRORS`, errors.slice(0, 3));
      await c.close();
    }
  }
  await b.close();
})();

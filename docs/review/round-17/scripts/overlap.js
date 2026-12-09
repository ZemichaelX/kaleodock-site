// Round 17: the hero's overlap check on short screens.
//
// For every viewport in SIZES and every Scene (Alt+0..7), it waits for the page to settle
// at the top (no scroll), then reads the bounding boxes of the hero's top-level pieces
// (the nav, the Island, the glass switch, the headline column's text, the launch card,
// the trust chips, the Scene keys, the desk widgets, the Scene hint, the dock toast and
// the dock) and reports every pair that overlaps. Then it checks the dock's own parts
// (the apps, widgets and tray groups, the Wallpaper and Edit buttons) sit inside the
// dock's box. Pairs closer than TIGHT px are listed as "tight" (not counted).
//
// Usage: node overlap.js [port] > report.json   (PORT 3412 by default)
//   SIZES=1366x768,1280x720   the viewports (default: the round 17 list)
//   SHOTS=<dir>               a screenshot per size and Scene, <dir>/<w>x<h>-<scene>.png
//   GL=1                      WebGL glass (no ?nogl=1); run under xvfb-run, headful
//   DOCK=S|M|L                the dock size (round 17c)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const PORT = process.argv[2] || process.env.PORT || 3412;
const GL = !!process.env.GL;
const SHOTS = process.env.SHOTS || '';
const TIGHT = 8;
const IDS = ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'];
const SIZES = (process.env.SIZES || '1280x720,1280x800,1366x768,1440x810,1440x900,1536x864,1600x900,1920x1080,2560x1080')
  .split(',').map((s) => s.split('x').map(Number));

const PIECES = {
  nav: 'nav.topnav',
  island: '#top .island',
  glass: '#top .tray',
  text: '#top .hero-col .hi-text',
  card: '#top .hero-col .hi-card',
  chips: '#top .hero-col ul[aria-label="In short"]',
  // After launch: Buy and Download free trial in place of the card (not shown before launch).
  buttons: '#top .hero-col .hero-card-wrap > div:not(.hi-text):not(.hi-card)',
  keys: '#top .hk-keys',
  widgets: '#top .kit-desk .kit-w',
  hint: '#top .scene-hint',
  toast: '#top .td-toast',
  dock: '#top .kdock',
};

async function measure(p) {
  return p.evaluate(([PIECES, TIGHT]) => {
    const vis = (el) => {
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const box = (el) => { const r = el.getBoundingClientRect(); return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; };
    const parts = [];
    for (const [name, sel] of Object.entries(PIECES)) {
      const els = [...document.querySelectorAll(sel)].filter(vis);
      els.forEach((el, i) => parts.push({ name: els.length > 1 ? `${name}${i + 1}` : name, kind: name, b: box(el) }));
    }
    const r1 = (v) => Math.round(v * 10) / 10;
    const overlaps = [], tight = [];
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const a = parts[i], b = parts[j];
      if (a.kind === b.kind && a.kind === 'widgets') continue;
      const dx = Math.max(a.b.x0 - b.b.x1, b.b.x0 - a.b.x1);
      const dy = Math.max(a.b.y0 - b.b.y1, b.b.y0 - a.b.y1);
      const gap = Math.max(dx, dy);
      if (gap < -0.5) overlaps.push(`${a.name} x ${b.name} (${r1(Math.min(-dx, -dy))}px)`);
      else if (gap < TIGHT) tight.push(`${a.name} / ${b.name} (${r1(gap)}px)`);
    }
    // The dock's own parts inside its box.
    const dock = document.querySelector('#top .kdock');
    const dockOut = [];
    if (dock && vis(dock)) {
      const d = box(dock);
      const kids = [...dock.querySelectorAll('[data-g], .wpk-btn, [data-edit-toggle]')].filter(vis);
      for (const k of kids) {
        const b = box(k);
        const name = k.dataset.g ? `dock:${k.dataset.g}` : k.matches('[data-edit-toggle]') ? 'dock:Edit' : 'dock:Wallpaper';
        const out = Math.max(d.x0 - b.x0, b.x1 - d.x1, d.y0 - b.y0, b.y1 - d.y1);
        if (out > 0.5) dockOut.push(`${name} outside the dock by ${r1(out)}px`);
      }
    }
    return {
      overlaps, tight, dockOut,
      boxes: Object.fromEntries(parts.map((x) => [x.name, [r1(x.b.x0), r1(x.b.y0), r1(x.b.x1), r1(x.b.y1)]])),
    };
  }, [PIECES, TIGHT]);
}

(async () => {
  const b = await chromium.launch(GL ? { headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const out = [];
  for (const [w, h] of SIZES) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    // Round 17c: DOCK=S|M|L runs with that dock size saved (the Edit tray's choice).
    if (process.env.DOCK) await c.addInitScript((size) => localStorage.setItem('kaleo-dock-setup-v1', JSON.stringify({ layouts: {}, edge: 'bottom', size, shape: 'full', battery: 'liquid' })), process.env.DOCK);
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${PORT}/${GL ? '' : '?nogl=1'}`, { waitUntil: 'load' });
    await p.waitForSelector('html[data-hydrated]');
    // The Scenes hint shows about 3s after load: wait for it, so it is measured too.
    await p.waitForTimeout(4200);
    await p.mouse.move(w / 2, h / 2);
    for (let k = 0; k < 8; k++) {
      await p.keyboard.press(`Alt+${k}`);
      await p.waitForTimeout(1300);
      const m = await measure(p);
      const row = { size: `${w}x${h}`, scene: IDS[k], ...m };
      out.push(row);
      process.stderr.write(`${row.size} ${row.scene}: ${m.overlaps.length + m.dockOut.length} ${[...m.overlaps, ...m.dockOut].join('; ')}\n`);
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${IDS[k]}.png`) });
      }
    }
    await c.close();
  }
  await b.close();
  process.stdout.write(JSON.stringify(out, null, 1));
})();

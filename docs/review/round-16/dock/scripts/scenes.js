// Every Scene once (Alt+0..7) for the dock, at 1440x900 (full frame) and the dock crop at 1920, 1366, 390.
// Prints what each dock shows (apps visible, widgets, tray parts, tile layout, ink).
const { browser, open, shot, dockClip } = require('./lib');

const SIZES = (process.env.SIZES || '1440x900,1920x1080,1366x768,1280x800,1024x768,390x844').split(',').map((s) => s.split('x').map(Number));

(async () => {
  const b = await browser();
  for (const [w, h] of SIZES) {
    const { c, p } = await open(b, { w, h });
    for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
      await p.keyboard.press(`Alt+${k}`);
      await p.waitForTimeout(1600);
      const info = await p.evaluate(() => {
        const bar = document.querySelector('#top .kdock');
        const apps = bar.querySelector('.dock-apps');
        const ar = apps.getBoundingClientRect();
        const vis = [...bar.querySelectorAll('[data-k=app]')].filter((e) => { const r = e.getBoundingClientRect(); return r.left >= ar.left - 1 && r.right <= ar.right + 1; }).map((e) => e.dataset.dockItem);
        const ws = [...bar.querySelectorAll('[data-k=widget]')].map((e) => e.dataset.dockItem + ':' + Math.round(e.getBoundingClientRect().width));
        const tray = [...bar.querySelectorAll('[data-part],[data-tile]')].map((e) => (e.dataset.part || e.dataset.tile) + ':' + Math.round(e.getBoundingClientRect().width));
        return { scene: document.querySelector('.experience')?.dataset.scene, apps: vis, widgets: ws, tray, ink: bar.dataset.legInk };
      });
      console.log(w, `Alt+${k}`, JSON.stringify(info));
      if (w === 1440) await shot(p, `scene-1440-alt${k}.jpg`);
      else if (k === 0 && w < 768) {
        // Phones: the dock sits at the foot of the hero desktop, below the fold.
        await p.evaluate(() => document.querySelector('#top .kdock').scrollIntoView({ block: 'end' }));
        await p.waitForTimeout(600);
        await shot(p, `dock-${w}.jpg`);
        await p.evaluate(() => window.scrollTo(0, 0));
      } else if (k === 0) await shot(p, `dock-${w}.jpg`, { clip: await dockClip(p, 40) });
    }
    if (p.errors.length) console.log(w, 'ERRORS', p.errors.slice(0, 3));
    await c.close();
  }
  await b.close();
})();

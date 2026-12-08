// The battery drag (Figma 433:24446): picked up, mid-drag moving right, dropped and settling. Frame strip.
// The pointer moves are dispatched in the page, 16 ms apart at about 750 px/s (driving the mouse from here
// only manages about ten moves a second under SwiftShader). The surface angle is logged every frame in the
// page for the numbers (max tilt, overshoot, time to flat). Also: Ring never sloshes; reduced motion keeps
// the surface level. Frames go to .tiles/; strips.py crops and lays them out (battery-drag-frames.jpg).
const fs = require('fs');
const path = require('path');
const { browser, open, setupWith, OUT } = require('./lib');
const TMP = path.join(OUT, 'scripts', '.tiles');
fs.mkdirSync(TMP, { recursive: true });

async function run(b, { style = 'liquid', reduced = false, tag }) {
  const { c, p } = await open(b, { reduced, q: '?tiles=full&battery=64', setup: setupWith({ battery: style, widgets: ['pomodoro'] }) });
  await p.waitForTimeout(1500);
  const box = await p.locator('[data-tile=battery]').boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const clip = { x: box.x - 150, y: box.y - 140, width: box.width + 420, height: box.height + 180 };
  await p.evaluate(() => {
    window.__log = [];
    const tile = document.querySelector('[data-tile=battery]');
    const f = () => {
      const s = tile.querySelector('.td-liquid > span');
      const m = s ? new DOMMatrix(getComputedStyle(s).transform) : null;
      const t = new DOMMatrix(getComputedStyle(tile).transform);
      window.__log.push({ t: performance.now(), deg: m ? (Math.atan2(m.b, m.a) * 180) / Math.PI : null, x: t.e, k: t.a });
      if (!window.__stop) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  const now = () => p.evaluate(() => performance.now());
  const state = () => p.evaluate(() => window.__log[window.__log.length - 1]);
  const lines = [];
  const snap = async (i, name) => {
    const s = await state();
    await p.screenshot({ path: path.join(TMP, `drag-${tag}-${i}.png`), clip });
    lines.push(`${name}: surface ${s.deg === null ? 'n/a' : s.deg.toFixed(1) + ' deg'}, tile x ${Math.round(s.x)}, scale ${s.k.toFixed(3)}`);
  };
  await p.mouse.move(cx, cy);
  await p.mouse.down();
  await p.mouse.move(cx + 8, cy - 2, { steps: 2 });
  await p.waitForTimeout(250);
  await snap(1, 'picked up');
  await p.evaluate(([x0, y0]) => new Promise((done) => {
    const t = document.querySelector('[data-tile=battery]');
    let i = 0;
    const step = () => {
      i++;
      t.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 1, clientX: x0 + 8 + i * 12, clientY: y0 - 2 }));
      if (i < 14) setTimeout(step, 16);
      else requestAnimationFrame(() => requestAnimationFrame(() => done()));
    };
    step();
  }), [cx, cy]);
  await snap(2, 'mid-drag, moving right');
  // A second burst (the screenshot paused the page and the surface settled), dropped while moving.
  const drop = await p.evaluate(([x0, y0]) => new Promise((done) => {
    const t = document.querySelector('[data-tile=battery]');
    let i = 0;
    const step = () => {
      i++;
      const clientX = x0 + 176 + i * 12;
      t.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 1, clientX, clientY: y0 - 2 }));
      if (i < 10) setTimeout(step, 16);
      else {
        t.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX, clientY: y0 - 2 }));
        done(performance.now());
      }
    };
    step();
  }), [cx, cy]);
  await p.mouse.up();
  for (const [i, ms] of [[3, 90], [4, 200], [5, 400], [6, 900]]) {
    const wait = drop + ms - (await now());
    if (wait > 0) await p.waitForTimeout(wait);
    await snap(i, `+${ms} ms after the drop`);
  }
  await p.waitForTimeout(400);
  const log = await p.evaluate(() => {
    window.__stop = true;
    return window.__log;
  });
  const maxDeg = Math.max(...log.map((l) => Math.abs(l.deg ?? 0)));
  const after = log.filter((l) => l.t > drop);
  const sign = Math.sign(log.reduce((a, l) => (Math.abs(l.deg ?? 0) > Math.abs(a) ? l.deg ?? 0 : a), 0)) || 1;
  const over = after.length ? Math.max(0, ...after.map((l) => -sign * (l.deg ?? 0))) : 0;
  const flat = after.find((l, i) => after.slice(i).every((x) => Math.abs(x.deg ?? 0) < 0.3));
  console.log(tag, `max tilt ${maxDeg.toFixed(1)} deg; after the drop, overshoot the other way ${over.toFixed(1)} deg; flat (under 0.3 deg) ${flat ? Math.round(flat.t - drop) + ' ms' : 'n/a'} after the drop`);
  lines.forEach((l) => console.log('  ', l));
  fs.writeFileSync(path.join(TMP, `drag-${tag}.json`), JSON.stringify({ clip: { x: 0, y: 0, w: clip.width, h: clip.height } }));
  await c.close();
}

(async () => {
  const b = await browser();
  await run(b, { tag: 'liquid' });
  await run(b, { style: 'ring', tag: 'ring' });
  await run(b, { reduced: true, tag: 'reduced' });
  await b.close();
})();

// The hero's first frames on load: cache disabled, CPU 4x, Chrome's trace screenshots (the
// Performance panel's filmstrip). For each frame: is the headline's ink dark or light, and is
// the wallpaper behind it dark or light? A dark headline on a dark wall (or light on light) is
// a flash. Cases: SCHEME=light|dark, PICK=<wallpaper id> (a saved Desktop pick), W x H.
// Round 18: the trace screenshots are small (about 500px wide), too small to tell dark text from a
// dark wall reliably, so a probe injected before any page script also logs every frame (rAF, from
// the first one the page gets): the headline's computed colour and opacity (with its ancestors),
// and which wallpaper is on top (the <picture>'s loaded file, its placeholder, a picked layer and
// its opacity). Its verdict per frame is in the "probe" output: FLASH = visible headline whose ink
// has the wall's tone.
// Usage: PORT=3411 SCHEME=dark SIZE=1440x900 [PICK=desktop/four-petals-night] [OUT=dir] node firstframes.js
const { chromium, devices } = require('playwright');
const fs = require('fs');
(async () => {
  const [w, h] = (process.env.SIZE || '1440x900').split('x').map(Number);
  const phone = w < 768;
  const b = await chromium.launch();
  const c = await b.newContext(phone ? { ...devices['Pixel 7'], viewport: { width: w, height: h }, colorScheme: process.env.SCHEME || 'light' } : { viewport: { width: w, height: h }, colorScheme: process.env.SCHEME || 'light' });
  if (process.env.PICK) await c.addInitScript((id) => localStorage.setItem('kaleo:wallpaper-picks:v1', JSON.stringify({ desktop: id })), process.env.PICK);
  await c.addInitScript(() => {
    const log = (window.__ff = []);
    const toneOf = (u) => (/four-petals-dark|scenes\/game|scenes\/night|scenes\/code|scenes\/stream/.test(u) ? 'dark' : /four-petals-light|glass-sunrise|scenes\/focus|scenes\/chill|scenes\/create/.test(u) ? 'light' : '?');
    const lum = (c) => { const m = c.match(/[\d.]+/g); return m ? (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 : -1; };
    const tick = () => {
      const e = document.querySelector('#top h1') || document.querySelector('#top .t-hero');
      const r = { t: Math.round(performance.now()) };
      if (e) {
        let o = 1;
        for (let x = e; x && x !== document.documentElement; x = x.parentElement) o *= +getComputedStyle(x).opacity;
        r.ink = lum(getComputedStyle(e).color) > 0.5 ? 'light' : 'dark';
        r.op = +o.toFixed(2);
        // The wall on top: a picked layer at 0.5 or more, else the top Scene layer (the first paint's
        // <picture>, or a later Scene's <img> fading in) once loaded, else the <picture>'s placeholder.
        let wall = '?';
        for (const l of document.querySelectorAll('.desktop > div[aria-hidden]')) {
          // Skip the picked layers' container (HeroCustomWall, read below) and layers fading in under half.
          if (l.classList.contains('pointer-events-none') || +getComputedStyle(l).opacity < 0.5) continue;
          const img = l.querySelector('img');
          if (img && img.complete && img.naturalWidth) wall = toneOf(img.currentSrc);
          else if (l.classList.contains('wall-pair')) wall = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          else if (img && /four-petals-light/.test(img.src)) wall = 'light';
          else wall = '?';
        }
        r.base = wall;
        for (const l of document.querySelectorAll('.desktop .hero-custom-wall')) {
          const lo = +getComputedStyle(l).opacity; const tone = toneOf(l.style.backgroundImage);
          if (lo >= 0.5) wall = tone;
          if (lo > 0.05 && lo < 0.95) r.fade = tone + '@' + lo.toFixed(2);
        }
        r.wall = wall;
        r.flash = r.op > 0.05 && r.ink === wall && !r.fade;
      }
      log.push(r);
      if (performance.now() < 9000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  const events = [];
  cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.screenshot', transferMode: 'ReportEvents' });
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load', timeout: 120000 });
  await p.waitForTimeout(6000);
  await cdp.send('Tracing.end');
  await done;
  // The headline's box, settled.
  const box = await p.evaluate(() => { const e = document.querySelector('#top h1') || document.querySelector('#top .t-hero'); const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const shots = events.filter((e) => e.name === 'Screenshot').sort((a, z) => a.ts - z.ts);
  const out = process.env.OUT; if (out) fs.mkdirSync(out, { recursive: true });
  const t0 = shots.length ? shots[0].ts : 0;
  const frames = [];
  shots.forEach((s, i) => { const f = `${out || '/tmp'}/f${String(i).padStart(3, '0')}.jpg`; if (out) fs.writeFileSync(f, Buffer.from(s.args.snapshot, 'base64')); frames.push({ i, ms: Math.round((s.ts - t0) / 1000), f }); });
  const probe = await p.evaluate(() => window.__ff);
  if (out) fs.writeFileSync(`${out}/probe.json`, JSON.stringify(probe));
  const seen = probe.filter((r) => r.ink && r.op > 0.05);
  const flashes = probe.filter((r) => r.flash);
  const firstSeen = seen[0] || null;
  const summary = { probeFrames: probe.length, firstVisibleHeadline: firstSeen, flashFrames: flashes.length, firstFlash: flashes[0] || null, lastFlash: flashes[flashes.length - 1] || null, fadeFrames: probe.filter((r) => r.fade).length, inkChanges: probe.filter((r, i) => i && r.ink && probe[i - 1].ink && r.ink !== probe[i - 1].ink).map((r) => ({ t: r.t, ink: r.ink, wall: r.wall, op: r.op, fade: r.fade })) };
  console.log(JSON.stringify({ box, summary, frames: frames.length, dpr: phone ? 2.625 : 1, frameTimes: frames.map((x) => x.ms) }));
  await b.close();
})();

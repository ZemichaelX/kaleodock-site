// Round 25: long tasks and long animation frames while "More than a taskbar" is on screen.
// 20 s at CPU 4x (CDP), after the section has mounted and settled. Usage:
//   node longtask.js [port] [width] [height] [anchor: grid|rows2]
const { chromium } = require('playwright');
const port = process.argv[2] || 3419;
const W = +(process.argv[3] || 1440), H = +(process.argv[4] || 900);
const where = process.argv[5] || 'grid';
const SECS = +(process.env.SECS || 20);
(async () => {
  const b = await chromium.launch(process.env.NOGL ? {} : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: W < 500 ? 2 : 1, isMobile: W < 500, hasTouch: W < 500 });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await p.addInitScript(() => {
    window.__lt = []; window.__loaf = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push({ t: e.startTime, d: e.duration }))).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ t: e.startTime, d: e.duration, block: e.blockingDuration, sl: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0, scripts: e.scripts.map((s) => ({ d: s.duration, f: s.forcedStyleAndLayoutDuration, k: `${s.invokerType}|${s.invoker}|${(s.sourceURL || '').split('/').pop()}:${s.sourceCharPosition}` })) }))).observe({ type: 'long-animation-frame', buffered: true });
  });
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto(`http://localhost:${port}/${process.env.Q || "?glassdebug&glassguard=off"}`, { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  await p.mouse.move(5, 5);
  await p.mouse.wheel(0, 60);
  await p.evaluate(() => { location.hash = 'more'; });
  await p.waitForTimeout(2500);
  // Centre the grid (or its second row on a phone) in the viewport.
  await p.evaluate((where) => {
    const g = document.querySelector('#more .mtt-grid');
    const cards = [...document.querySelectorAll('#more .mtt-card')];
    const el = where === 'grid' ? g : cards[+where] || g;
    const r = el.getBoundingClientRect();
    scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2);
  }, where);
  if (process.env.INJECT) await p.evaluate(process.env.INJECT);
  await p.waitForTimeout(3000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = await p.evaluate(() => { window.__f = []; let last = performance.now(); const f = (t) => { window.__f.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); return performance.now(); });
  await p.waitForTimeout(SECS * 1000);
  const res = await p.evaluate((t0) => {
    window.__stop = true;
    const el = performance.now() - t0;
    const lt = window.__lt.filter((e) => e.t >= t0);
    const L = window.__loaf.filter((e) => e.t >= t0);
    const S = L.flatMap((f) => f.scripts);
    const top = {};
    for (const s of S) top[s.k] = (top[s.k] || 0) + s.d;
    const steps = [...document.querySelectorAll('#more [data-mtt-step]')].map((e) => e.getAttribute('data-mtt-step')).join(',');
    return {
      secs: Math.round(el / 100) / 10,
      fps: Math.round((window.__f.length / el) * 1000 * 10) / 10,
      over33: window.__f.filter((x) => x > 33).length,
      longTasks: lt.length, maxLong: Math.round(Math.max(0, ...lt.map((e) => e.d))),
      loaf: L.length, maxLoaf: Math.round(Math.max(0, ...L.map((e) => e.d))), blocking: Math.round(L.reduce((x, e) => x + e.block, 0)),
      forcedOver5: S.filter((s) => s.f > 5).length,
      worstStyleLayout: Math.round(Math.max(0, ...L.map((f) => f.sl))),
      top: Object.entries(top).sort((a, z) => z[1] - a[1]).slice(0, 5).map(([k, v]) => `${Math.round(v)}ms ${k}`),
      steps,
      forcedBy: S.filter((s) => s.f > 5).map((s) => `${Math.round(s.f)}ms ${s.k}`),
    };
  }, t0);
  console.log(`${W}x${H} @${where}, CPU 4x, ${res.secs}s: fps ${res.fps}, frames>33ms ${res.over33}, long tasks ${res.longTasks} (max ${res.maxLong} ms), LoAF ${res.loaf} (max ${res.maxLoaf} ms, blocking ${res.blocking} ms), forced>5ms ${res.forcedOver5}, worst frame style+layout ${res.worstStyleLayout} ms`);
  if (res.top.length) console.log('  LoAF scripts: ' + res.top.join(' | '));
  if (res.forcedBy.length) console.log('  forced by: ' + res.forcedBy.join(' | '));
  if (res.steps) console.log('  card steps at end: ' + res.steps);
  await b.close();
})();

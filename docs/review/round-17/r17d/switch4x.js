// Round 17d: the owner's test on this machine. CPU throttled 4x (CDP), 16 Scene switches
// (Alt+1..7, Alt+0, twice, 1.2 s apart) after a warm pass. Reports per run:
// fps over the switching window, frames over 33 ms, long tasks (> 50 ms) and the longest,
// LoAF scripts forcing style and layout > 5 ms (count, worst, total), and the frames' own
// style and layout time (LoAF: from styleAndLayoutStart to the frame's end), worst and total.
// Usage: PORTS=3410,3411 RUNS=3 [GL=1] [RATE=4] node switch4x.js
const { chromium } = require('playwright');
(async () => {
  const gl = !!process.env.GL;
  const b = await chromium.launch(gl ? { headless: !process.env.HEADFUL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const ports = (process.env.PORTS || '3410,3411').split(',');
  const rate = +(process.env.RATE || 4);
  for (let r = 0; r < +(process.env.RUNS || 3); r++) for (const port of ports) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await c.newPage();
    const cdp = await c.newCDPSession(p);
    await p.addInitScript(() => {
      window.__lt = []; window.__loaf = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(e.duration))).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ end: e.startTime + e.duration, sl: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0, scripts: e.scripts.map((s) => ({ f: s.forcedStyleAndLayoutDuration, k: `${s.invokerType}|${s.invoker}|${(s.sourceURL || '').split('/').pop()}:${s.sourceCharPosition}` })) }))).observe({ type: 'long-animation-frame', buffered: true });
    });
    await p.route('**/api.open-meteo.com/**', (x) => x.abort());
    await p.goto(`http://localhost:${port}/${gl ? '?glassdebug&glassguard=off' : '?nogl=1'}${process.env.Q || ''}`, { waitUntil: 'load' });
    // Round 24b: CSSX adds a stylesheet (e.g. the ink crossfade turned off, to measure its cost).
    if (process.env.CSSX) await p.addStyleTag({ content: process.env.CSSX });
    await p.waitForTimeout(3000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
    await p.waitForTimeout(3000);
    await p.evaluate(() => { window.__lt0 = window.__lt.length; window.__l0 = window.__loaf.length; window.__f = []; window.__t0 = performance.now(); let last = performance.now(); const f = (t) => { window.__f.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    for (let rep = 0; rep < 2; rep++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const res = await p.evaluate(() => {
      window.__stop = true;
      const el = performance.now() - window.__t0;
      const lt = window.__lt.slice(window.__lt0);
      const L = window.__loaf.slice(window.__l0);
      const S = L.flatMap((f) => f.scripts);
      const forced = S.filter((s) => s.f > 5);
      const top = {};
      for (const s of forced) top[s.k] = (top[s.k] || 0) + s.f;
      return {
        fps: Math.round((window.__f.length / el) * 1000 * 10) / 10,
        over33: window.__f.filter((x) => x > 33).length,
        longTasks: lt.length, maxLong: Math.round(Math.max(0, ...lt)),
        forcedOver5: forced.length, worstForced: Math.round(Math.max(0, ...S.map((s) => s.f))), totalForced: Math.round(S.reduce((x, s) => x + s.f, 0)),
        worstStyleLayout: Math.round(Math.max(0, ...L.map((f) => f.sl))), styleLayout: Math.round(L.reduce((x, f) => x + f.sl, 0)),
        top: Object.entries(top).sort((a, z) => z[1] - a[1]).slice(0, 4).map(([k, v]) => `${Math.round(v)}ms ${k}`),
      };
    });
    console.log(`${port} run${r + 1}: fps ${res.fps}, frames>33ms ${res.over33}, long tasks ${res.longTasks} (max ${res.maxLong}), forced>5ms ${res.forcedOver5} (worst ${res.worstForced}, total ${res.totalForced}), frame style+layout worst ${res.worstStyleLayout} total ${res.styleLayout}${res.top.length ? '\n      ' + res.top.join('\n      ') : ''}`);
    await c.close();
  }
  await b.close();
})();

// Round 17c: the owner's capture on this machine. 16 Scene switches (Alt+1..7, Alt+0, twice,
// 1.2 s apart) after a warm pass; every script inside a long animation frame, with its
// forcedStyleAndLayoutDuration. Reports how many scripts forced over 5 ms, the worst, the total,
// and the scripts that forced most (invoker and source position).
// Usage: PORTS=3410,3411 node loaf-switch.js   (GL=1 for WebGL forced on; RUNS=n repeats)
const { chromium } = require('playwright');
(async () => {
  const gl = !!process.env.GL;
  const b = await chromium.launch(gl ? { headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const ports = (process.env.PORTS || '3410,3411').split(',');
  const runs = +(process.env.RUNS || 2);
  for (let r = 0; r < runs; r++) for (const port of ports) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await c.newPage();
    await p.addInitScript(() => {
      window.__loaf = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ d: e.duration, block: e.blockingDuration, scripts: e.scripts.map((s) => ({ k: `${s.invokerType}|${s.invoker}|${(s.sourceURL || '').split('/').pop()}:${s.sourceCharPosition}|${s.sourceFunctionName || ''}`, d: s.duration, f: s.forcedStyleAndLayoutDuration })) }))).observe({ type: 'long-animation-frame', buffered: true });
    });
    await p.route('**/api.open-meteo.com/**', (x) => x.abort());
    await p.goto(`http://localhost:${port}/${gl ? '?glassguard=off' : '?nogl=1'}`, { waitUntil: 'load' });
    await p.waitForTimeout(3000);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(900); }
    await p.waitForTimeout(2500);
    await p.evaluate(() => { window.__l0 = window.__loaf.length; });
    for (let rep = 0; rep < 2; rep++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const res = await p.evaluate(() => {
      const L = window.__loaf.slice(window.__l0);
      const S = L.flatMap((f) => f.scripts);
      const agg = {};
      for (const s of S) { const a = (agg[s.k] ||= { n: 0, f: 0, max: 0, over5: 0 }); a.n++; a.f += s.f; a.max = Math.max(a.max, s.f); if (s.f > 5) a.over5++; }
      return {
        frames: L.length,
        over5: S.filter((s) => s.f > 5).length,
        maxForced: Math.round(Math.max(0, ...S.map((s) => s.f))),
        totalForced: Math.round(S.reduce((x, s) => x + s.f, 0)),
        script: Math.round(S.reduce((x, s) => x + s.d, 0)),
        longestScript: Math.round(Math.max(0, ...S.map((s) => s.d))),
        scriptsOver50: S.filter((s) => s.d > 50).length,
        top: Object.entries(agg).filter(([, v]) => v.f > 0).sort((a, z) => z[1].f - a[1].f).slice(0, 8).map(([k, v]) => `   forced ${String(Math.round(v.f)).padStart(5)}ms max ${String(Math.round(v.max)).padStart(3)} over5 ${v.over5} n ${v.n}  ${k.slice(0, 150)}`),
      };
    });
    console.log(`${port} run${r + 1}: LoAF frames ${res.frames}, scripts forcing >5ms: ${res.over5}, worst forced ${res.maxForced}ms, total forced ${res.totalForced}ms | script time ${res.script}ms, longest script ${res.longestScript}ms, scripts over 50ms ${res.scriptsOver50}`);
    console.log(res.top.join('\n'));
    await c.close();
  }
  await b.close();
})();

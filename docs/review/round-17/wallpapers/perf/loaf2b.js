// Scene switching with WebGL forced on (?glassguard=off): every script entry inside long animation frames, summed by source position.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const B of (process.env.PORTS || '3205,3202').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.addInitScript(() => {
      window.__loaf = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ d: e.duration, scripts: e.scripts.map((s) => ({ k: `${s.invokerType}|${s.invoker}|${(s.sourceURL || '').split('/').pop()}:${s.sourceCharPosition}|${s.sourceFunctionName || ''}`, d: s.duration, f: s.forcedStyleAndLayoutDuration })) }))).observe({ type: 'long-animation-frame', buffered: true });
    });
    if (process.env.ROUTE) await p.route('**/api.open-meteo.com/**', (r) => r.abort()); // routing turns the HTTP cache off
    await p.goto(`http://localhost:${B}/${process.env.Q || '?glassguard=off'}`, { waitUntil: 'load' });
    for (let k = 0; k < 60 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(250);
    const glass = await p.evaluate(() => document.documentElement.dataset.glass);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
    await p.waitForTimeout(2000);
    // Round 17: wait until every Scene's texture is on every canvas (the idle preload has finished), up to 60 s.
    const t0 = Date.now(); let up = '';
    for (let i = 0; i < 120; i++) { up = await p.evaluate(() => { const e = window.__kdGlass; if (!e) return 'n/a'; const s = e.surfaces; return s.map((x) => Object.keys(x.tex).filter((k) => !k.startsWith('custom:')).length).join('/'); }); if (up === 'n/a' || up.split('/').every((n) => +n >= 8)) break; await p.waitForTimeout(500); }
    console.log(`   textures per canvas before measuring: ${up} (waited ${Math.round((Date.now() - t0) / 1000)} s)`);
    await p.evaluate(() => { window.__l0 = window.__loaf.length; });
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1800); }
    const r = await p.evaluate(() => {
      const L = window.__loaf.slice(window.__l0); const agg = {};
      for (const f of L) for (const s of f.scripts) { const a = (agg[s.k] ||= { n: 0, d: 0, f: 0, max: 0 }); a.n++; a.d += s.d; a.f += s.f; a.max = Math.max(a.max, s.d); }
      return { frames: L.length, total: Math.round(L.reduce((x, f) => x + f.d, 0)), top: Object.entries(agg).sort((a, b) => b[1].d - a[1].d).slice(0, 14).map(([k, v]) => `${String(Math.round(v.d)).padStart(6)}ms n=${v.n} max=${Math.round(v.max)} forced=${Math.round(v.f)}  ${k}`) };
    });
    console.log(`== ${B} glass=${glass} loafFrames=${r.frames} loafTotal=${r.total}ms`); console.log(r.top.join('\n'));
    await c.close();
  }
  await b.close();
})();

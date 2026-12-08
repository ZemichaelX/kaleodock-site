// Full-page wheel scroll at 1536x864 (WebGL off so only the CSS glass differs), three runs per build: frame times and long tasks.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const B of (process.env.PORTS || '3204,3202').split(',').map(Number)) for (let run = 0; run < +(process.env.RUNS || 3); run++) {
    const c = await b.newContext({ viewport: { width: 1536, height: 864 } }); const p = await c.newPage();
    await p.addInitScript(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); });
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/?nogl=1`, { waitUntil: 'load' }); if (process.env.CSS) await p.addStyleTag({ content: process.env.CSS }); await p.waitForTimeout(2500); await p.mouse.move(768, 500);
    await p.evaluate(() => { window.__f = []; let last = performance.now(); const f = (t) => { window.__f.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__lt0 = window.__lt.length; });
    for (let i = 0; i < 260 && (await p.evaluate(() => scrollY + innerHeight < document.documentElement.scrollHeight - 4)); i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(45); }
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => { window.__stop = true; const f = window.__f.slice(5).sort((a, b) => a - b); const q = (x) => Math.round(f[Math.floor(f.length * x)]); const lt = window.__lt.slice(window.__lt0); return { frames: f.length, p50: q(0.5), p95: q(0.95), over50: f.filter((x) => x > 50).length, longTasks: lt.length, maxLong: Math.max(0, ...lt) }; });
    console.log((B === 3382 ? 'round16-dock ' : 'baseline-' + B + ' ') + (process.env.LABEL || ''), JSON.stringify(r));
    await c.close();
  }
  await b.close();
})();

// Scene switching at the top, 1440x900: long tasks and Long Animation Frames (script attribution, forced style/layout). Interleaved builds.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const all = {};
  for (const B of (process.env.PORTS || '3204,3202,3204,3202,3204,3202').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1536, height: 864 } }); const p = await c.newPage();
    await p.addInitScript(() => {
      window.__lt = []; window.__loaf = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ d: Math.round(e.duration), block: Math.round(e.blockingDuration), render: Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), style: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), scripts: e.scripts.map((s) => ({ d: Math.round(s.duration), forced: Math.round(s.forcedStyleAndLayoutDuration), inv: s.invoker, src: (s.sourceURL || '').split('/').pop() + ':' + s.sourceCharPosition, fn: s.sourceFunctionName })) }))).observe({ type: 'long-animation-frame', buffered: true });
    });
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/${process.env.Q ?? '?nogl=1'}`, { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await p.mouse.move(768, 500);
    await p.evaluate(() => { window.__lt0 = window.__lt.length; window.__loaf0 = window.__loaf.length; });
    for (let i = 0; i < 260 && (await p.evaluate(() => scrollY + innerHeight < document.documentElement.scrollHeight - 4)); i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(45); }
    await p.waitForTimeout(600);
    const res = await p.evaluate(() => ({ lt: window.__lt.slice(window.__lt0), loaf: window.__loaf.slice(window.__loaf0) }));
    const name = B === 3204 ? 'main' : 'round13';
    const scr = res.loaf.flatMap((f) => f.scripts).filter((s) => s.d >= 15);
    const blocking = res.loaf.filter((f) => f.block > 0);
    console.log(name.padEnd(8), `longTasks ${res.lt.length} [${res.lt.join(',')}] | LoAF ${res.loaf.length}, blocking ${blocking.length}, max script ${Math.max(0, ...res.loaf.flatMap((f) => f.scripts.map((s) => s.d)))}ms, max forced ${Math.max(0, ...res.loaf.flatMap((f) => f.scripts.map((s) => s.forced)))}ms`);
    const allS = res.loaf.flatMap((f) => f.scripts);
    console.log('   ', `script total ${allS.reduce((a, s) => a + s.d, 0)}ms, scripts over 50ms: ${allS.filter((s) => s.d > 50).map((s) => s.d + ' ' + s.inv).join('; ') || 'none'}`);
    (all[name] = all[name] || []).push(res);
    await c.close();
  }
  require('fs').writeFileSync('/tmp/claude-0/r13/ev/loaf-' + (process.env.TAG || 'switch') + '.json', JSON.stringify(all));
  await b.close();
})();

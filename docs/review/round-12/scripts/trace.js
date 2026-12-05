// One wheel scroll through the page per build, with a devtools timeline trace: total time per event type on the main thread.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const B of (process.env.PORTS || '3204,3202').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1536, height: 864 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/?nogl=1`, { waitUntil: 'load' }); await p.waitForTimeout(2500); await p.mouse.move(768, 500);
    // warm: one pass to mount the sections, then back to top
    for (let i = 0; i < 80; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(30); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
    await b.startTracing(p, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
    for (let i = 0; i < 260 && (await p.evaluate(() => scrollY + innerHeight < document.documentElement.scrollHeight - 4)); i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(45); }
    const buf = await b.stopTracing();
    const ev = JSON.parse(buf.toString()).traceEvents;
    const main = ev.find((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain' && ev.some((x) => x.pid === e.pid && x.name === 'UpdateLayoutTree'));
    const tot = {};
    for (const e of ev) if (e.ph === 'X' && main && e.pid === main.pid && e.tid === main.tid && e.dur) tot[e.name] = (tot[e.name] || 0) + e.dur / 1000;
    const top = Object.entries(tot).filter(([k]) => ['UpdateLayoutTree', 'Layout', 'Paint', 'PrePaint', 'Layerize', 'FunctionCall', 'TimerFire', 'FireAnimationFrame', 'EventDispatch', 'ParseAuthorStyleSheet', 'RunTask', 'HitTest', 'ScheduleStyleRecalculation', 'v8.run', 'Commit', 'UpdateLayer', 'RasterTask'].includes(k)).sort((a, b) => b[1] - a[1]);
    const recalcs = ev.filter((e) => e.ph === 'X' && e.name === 'UpdateLayoutTree' && main && e.pid === main.pid && e.tid === main.tid);
    const elems = recalcs.reduce((a, e) => a + (e.args?.elementCount || 0), 0);
    console.log(B === 3204 ? 'main   ' : 'round12', top.map(([k, v]) => `${k} ${Math.round(v)}ms`).join(', '), `| recalcs ${recalcs.length}, max ${Math.round(Math.max(...recalcs.map((e) => e.dur / 1000)))}ms, elements ${elems}`);
    await c.close();
  }
  await b.close();
})();

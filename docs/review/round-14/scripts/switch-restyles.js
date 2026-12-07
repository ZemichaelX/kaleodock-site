// Round 14 (owner item 3): forced vs frame restyles per warm Scene switch, all sections mounted, CSS glass (no GPU noise).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const B of (process.env.PORTS || '3212,3216').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.goto(`http://localhost:${B}/?glassdebug&glassguard=off#faq`, { waitUntil: 'load' });
    await p.waitForTimeout(4000); await p.evaluate(() => { history.replaceState(null, '', location.pathname + location.search); window.scrollTo(0, 0); });
    await p.waitForTimeout(2000);
    await p.evaluate((m) => { const e = window.__kdGlass; e.trackPerf = () => {}; e.setMode(m); }, process.env.MODE || 'css');
    await p.waitForTimeout(2000);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1000); }
    await p.waitForTimeout(5000);
    await b.startTracing(p, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const ev = JSON.parse((await b.stopTracing()).toString()).traceEvents;
    const main = ev.find((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain' && ev.some((x) => x.pid === e.pid && x.name === 'UpdateLayoutTree'));
    const mine = ev.filter((e) => e.ph === 'X' && e.pid === main.pid && e.tid === main.tid && e.dur);
    const js = mine.filter((e) => e.name === 'FunctionCall' || e.name === 'EvaluateScript' || e.name === 'TimerFire' || e.name === 'EventDispatch');
    const inJs = (e) => js.some((j) => j.ts <= e.ts && j.ts + j.dur >= e.ts + e.dur);
    let fEl = 0, fMs = 0, fN = 0, rEl = 0, rMs = 0;
    for (const e of mine) if (e.name === 'UpdateLayoutTree') { const n = e.args?.elementCount || 0; if (inJs(e)) { fEl += n; fMs += e.dur / 1000; fN++; } else { rEl += n; rMs += e.dur / 1000; } }
    const tasks = mine.filter((e) => e.name === 'RunTask').map((e) => e.dur / 1000).sort((a, b) => b - a);
    const scriptMs = js.filter((j) => !js.some((o) => o !== j && o.ts <= j.ts && o.ts + o.dur >= j.ts + j.dur)).reduce((a, j) => a + j.dur / 1000, 0);
    console.log(`port ${B}: forced restyles ${fN} (${fEl} elements, ${Math.round(fMs)}ms), frame restyles ${rEl} elements (${Math.round(rMs)}ms), script ${Math.round(scriptMs)}ms, tasks >50ms ${tasks.filter((t) => t > 50).length}, top tasks ${tasks.slice(0, 5).map(Math.round).join(',')}`);
    await c.close();
  }
  await b.close();
})();

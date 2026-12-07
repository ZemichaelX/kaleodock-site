// Trace Scene switching at the top (1440x900, ?nogl=1) and break every main-thread task over 50ms into what ran inside it.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const B of (process.env.PORTS || '3204,3202').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/${process.env.Q ?? '?nogl=1'}`, { waitUntil: 'load' }); await p.waitForTimeout(2500);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(900); }
    await p.waitForTimeout(1500);
    await b.startTracing(p, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'v8.execute'] });
    for (let r = 0; r < 2; r++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const ev = JSON.parse((await b.stopTracing()).toString()).traceEvents;
    const main = ev.find((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain' && ev.some((x) => x.pid === e.pid && x.name === 'UpdateLayoutTree'));
    const mine = ev.filter((e) => e.ph === 'X' && e.pid === main.pid && e.tid === main.tid && e.dur);
    const tasks = mine.filter((e) => e.name === 'RunTask' && e.dur > 50000);
    const summary = tasks.map((t) => {
      const inside = {}; for (const e of mine) if (e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && ['FunctionCall', 'EventDispatch', 'TimerFire', 'FireAnimationFrame', 'UpdateLayoutTree', 'Layout', 'Paint', 'PrePaint', 'Layerize', 'Commit', 'HitTest', 'v8.compile', 'EvaluateScript', 'ParseHTML', 'MinorGC', 'MajorGC', 'V8.GC_SCAVENGER', 'DecodeImage'].includes(e.name)) inside[e.name] = (inside[e.name] || 0) + e.dur / 1000;
      return Math.round(t.dur / 1000) + 'ms: ' + Object.entries(inside).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ');
    });
    const tot = {}; for (const e of mine) if (['FunctionCall', 'UpdateLayoutTree', 'Layout', 'Paint', 'PrePaint', 'Layerize', 'Commit'].includes(e.name)) tot[e.name] = (tot[e.name] || 0) + e.dur / 1000;
    console.log(B === 3204 ? 'main   ' : 'round13', `tasks>50ms ${tasks.length} | totals ${Object.entries(tot).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')}`);
    summary.forEach((s) => console.log('   ', s));
    for (const t of tasks) {
      const fc = mine.filter((e) => e.name === 'FunctionCall' && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.dur > 10000);
      for (const f of fc) {
        const d = f.args?.data || {};
        const inner = mine.filter((e) => (e.name === 'UpdateLayoutTree' || e.name === 'Layout') && e.ts >= f.ts && e.ts + e.dur <= f.ts + f.dur);
        const st = inner.map((e) => (e.args?.beginData?.stackTrace || e.args?.data?.stackTrace || []).slice(0, 4).map((x) => `${x.functionName || '?'}@${(x.url || '').split('/').pop()}:${x.lineNumber}:${x.columnNumber}`).join(' < ')).filter(Boolean);
        console.log('      FunctionCall', Math.round(f.dur / 1000) + 'ms', `${d.functionName || '?'} ${String(d.url || '').split('/').pop()}:${d.lineNumber}:${d.columnNumber}`, '| forced:', st.slice(0, 2).join(' || '));
      }
    }
    await c.close();
  }
  await b.close();
})();

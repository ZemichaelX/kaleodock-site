// Round 17: the layout work in Scene switches, counted from a Chrome trace (less load-dependent
// than long tasks on a shared machine). After a warm pass, 16 switches (Alt + 1..7, 0, twice,
// 1.2s apart) under a devtools.timeline trace; it counts the Layout and UpdateLayoutTree
// (style) events, how many of them were forced by script (they carry a stack), and their
// total time. Builds interleaved.
//
// Usage: node switchtrace.js   PORTS=3413,3412,3413,3412 NAMES=3413:base,3412:r17 VIEWPORT=1280x720
const { chromium } = require('playwright');
const ports = (process.env.PORTS || '3413,3412,3413,3412').split(',').map(Number);
const names = Object.fromEntries((process.env.NAMES || '3413:base,3412:r17-short').split(',').map((s) => s.split(':')));
const [VW, VH] = (process.env.VIEWPORT || '1440x900').split('x').map(Number);
(async () => {
  const b = await chromium.launch();
  for (const B of ports) {
    const c = await b.newContext({ viewport: { width: VW, height: VH } });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/?nogl=1`, { waitUntil: 'load' });
    await p.waitForSelector('html[data-hydrated]');
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(900); }
    await p.waitForTimeout(2500);
    const cdp = await c.newCDPSession(p);
    const events = [];
    cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
    const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline.stack', transferMode: 'ReportEvents' });
    for (let r = 0; r < 2; r++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    await cdp.send('Tracing.end');
    await done;
    const pick = (n) => events.filter((e) => e.name === n && e.ph === 'X');
    const sum = (a) => Math.round(a.reduce((t, e) => t + (e.dur || 0), 0) / 1000);
    const forced = (a) => a.filter((e) => e.args?.beginData?.stackTrace?.length || e.args?.data?.stackTrace?.length);
    const L = pick('Layout'), S = pick('UpdateLayoutTree');
    console.log(`${(names[B] || B).padEnd(10)} ${VW}x${VH}`, JSON.stringify({ layouts: L.length, layoutMs: sum(L), forcedLayouts: forced(L).length, forcedLayoutMs: sum(forced(L)), styles: S.length, styleMs: sum(S), forcedStyles: forced(S).length }));
    await c.close();
  }
  await b.close();
})();

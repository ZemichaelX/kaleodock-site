// What invalidates style during Scene switches: Chrome's invalidation tracking, the changed
// attributes/classes/properties and the element they changed on, counted over 8 switches.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
  await p.waitForTimeout(2000);
  const events = [];
  cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline.invalidationTracking', transferMode: 'ReportEvents' });
  for (const k of [2, 5]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
  await cdp.send('Tracing.end');
  await done;
  const ult = events.filter((e) => e.name === 'UpdateLayoutTree' && e.ph === 'X').sort((a, z) => a.ts - z.ts);
  const inv = events.filter((e) => e.name === 'StyleRecalcInvalidationTracking' || e.name === 'ScheduleStyleInvalidationTracking').sort((a, z) => a.ts - z.ts);
  const big = {};
  let j = 0, prev = 0;
  for (const u of ult) {
    const n = u.args?.elementCount ?? 0;
    const causes = {};
    while (j < inv.length && inv[j].ts <= u.ts) { const d = inv[j].args?.data || {}; if (inv[j].ts >= prev) { const what = d.changedAttribute ? `attr ${d.changedAttribute}` : d.changedClass ? `class ${d.changedClass}` : d.reason || '?'; const k = `${what} @ ${(d.nodeName || '').replace(/ class='([^' ]+)[^']*'/, '.$1')}`; causes[k] = (causes[k] || 0) + 1; } j++; }
    prev = u.ts;
    if (u.dur / 1000 >= 2) console.log(`  ${(u.ts / 1000 % 100000).toFixed(0).padStart(6)} recalc ${String(n).padStart(4)} el ${(u.dur / 1000).toFixed(1).padStart(5)} ms | ${Object.entries(causes).sort((a, z) => z[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' x' + v).join(' ; ').slice(0, 260)}`);
    if (n >= 300) { const sig = Object.keys(causes).sort().slice(0, 6).join(' + ') || '(none recorded)'; const a = (big[sig] ||= { count: 0, el: 0, ms: 0 }); a.count++; a.el += n; a.ms += u.dur / 1000; }
  }
  for (const l of events.filter((e) => e.name === 'Layout' && e.ph === 'X' && e.dur > 2000)) console.log(`  ${(l.ts / 1000 % 100000).toFixed(0).padStart(6)} layout ${(l.dur / 1000).toFixed(1)} ms dirty ${l.args?.beginData?.dirtyObjects}/${l.args?.beginData?.totalObjects}`);
  for (const [sig, a] of Object.entries(big).sort((x, z) => z[1].ms - x[1].ms).slice(0, 14)) console.log(`${String(a.count).padStart(3)}x ${String(Math.round(a.el / a.count)).padStart(5)} el ${String(Math.round(a.ms)).padStart(5)} ms | ${sig.slice(0, 330)}`);
  await b.close();
  return;
  const agg = {};
  const names = new Set();
  for (const e of events) {
    names.add(e.name);
    const d = e.args?.data;
    if (!d) continue;
    if (e.name === 'StyleRecalcInvalidationTracking' || e.name === 'ScheduleStyleInvalidationTracking' || e.name === 'StyleInvalidatorInvalidationTracking') {
      const what = d.changedAttribute ? `attr ${d.changedAttribute}` : d.changedClass ? `class ${d.changedClass}` : d.changedId ? `id ${d.changedId}` : d.changedPseudo ? `pseudo ${d.changedPseudo}` : d.reason || '?';
      const k = `${e.name.replace('InvalidationTracking', '')} | ${what} | ${d.nodeName || ''}`.slice(0, 160);
      agg[k] = (agg[k] || 0) + 1;
    }
  }
  const rows = Object.entries(agg).sort((a, z) => z[1] - a[1]);
  for (const [k, n] of rows.slice(0, +(process.env.TOP || 40))) console.log(String(n).padStart(6), k);
  await b.close();
})();

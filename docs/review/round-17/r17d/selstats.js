// CSS selector statistics during Scene switches (Chrome's "selector stats" trace): the
// selectors that cost the most style time, summed over 8 switches.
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
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-blink.debug', transferMode: 'ReportEvents' });
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
  await cdp.send('Tracing.end');
  await done;
  const agg = {};
  for (const e of events) {
    const st = e.args?.selector_stats?.selector_timings;
    if (!st) continue; if (!globalThis.__shown) { globalThis.__shown = 1; console.log('sample keys', Object.keys(st[0] || {})); }
    for (const t of st) {
      const a = (agg[t.selector] ||= { us: 0, att: 0, mat: 0, fast: 0 });
      a.us += (t['elapsed (us)'] ?? t.elapsed ?? 0); a.att += t.match_attempts; a.mat += t.match_count; a.fast += t.fast_reject_count || 0;
    }
  }
  const rows = Object.entries(agg).sort((a, z) => z[1].us - a[1].us);
  const tot = rows.reduce((x, r) => x + r[1].us, 0);
  console.log(`selector match time ${Math.round(tot / 1000)} ms over ${rows.length} selectors`);
  for (const [sel, a] of rows.slice(0, +(process.env.TOP || 30))) console.log(`${String(Math.round(a.us / 1000)).padStart(5)}ms att ${String(a.att).padStart(7)} match ${String(a.mat).padStart(6)}  ${sel.slice(0, 160)}`);
  await b.close();
})();

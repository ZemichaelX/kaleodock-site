// Style recalcs during Scene switches: a Chrome trace of 8 switches (CPU 4x), every
// UpdateLayoutTree event with its element count and duration; the biggest per switch.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
  await p.waitForTimeout(2500);
  const events = [];
  cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
  const marks = [];
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { marks.push(await p.evaluate(() => performance.timeOrigin + performance.now())); await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
  await cdp.send('Tracing.end');
  await done;
  const ult = events.filter((e) => e.name === 'UpdateLayoutTree' && e.ph === 'X');
  const lay = events.filter((e) => e.name === 'Layout' && e.ph === 'X');
  const all = ult.map((e) => ({ ts: e.ts / 1000, dur: e.dur / 1000, n: e.args?.elementCount ?? e.args?.data?.elementCount ?? 0 }));
  all.sort((a, z) => z.n - a.n);
  const sum = (a, f) => a.reduce((x, e) => x + f(e), 0);
  console.log(`style recalcs: ${ult.length}, total ${Math.round(sum(all, (e) => e.dur))} ms, elements ${sum(all, (e) => e.n)}; layouts ${lay.length}, total ${Math.round(sum(lay, (e) => e.dur / 1000))} ms`);
  console.log('biggest recalcs (elements, ms):', all.slice(0, 12).map((e) => `${e.n}/${Math.round(e.dur)}`).join('  '));
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(all));
  await b.close();
})();

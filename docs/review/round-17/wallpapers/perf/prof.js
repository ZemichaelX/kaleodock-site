// CPU profile of the measured Scene switches (WebGL forced, after every texture is uploaded): top functions by self time.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const B = +(process.env.PORT || 3411);
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
  await p.goto(`http://localhost:${B}/${process.env.Q || '?glassdebug&glassguard=off'}`, { waitUntil: 'load' });
  for (let k = 0; k < 60 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(250);
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
  await p.waitForTimeout(2000);
  for (let i = 0; i < 120; i++) { const up = await p.evaluate(() => { const e = window.__kdGlass; return e ? e.surfaces.map((x) => Object.keys(x.tex).length).join('/') : 'n/a'; }); if (up === 'n/a' || up.split('/').every((n) => +n >= 8)) break; await p.waitForTimeout(500); }
  const cdp = await c.newCDPSession(p);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1800); }
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map(); const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas; const counts = new Map();
  profile.samples.forEach((id, i) => counts.set(id, (counts.get(id) || 0) + (dt[i] || 0)));
  const parent = new Map(); for (const n of profile.nodes) for (const ch of n.children || []) parent.set(ch, n.id);
  const label = (n) => `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').split('/').pop()}:${n.callFrame.lineNumber}:${n.callFrame.columnNumber}`;
  for (const [id, us] of counts) { const n = byId.get(id); const k = label(n); self.set(k, (self.get(k) || 0) + us); }
  console.log('top self time (ms):');
  [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, v]) => console.log(String(Math.round(v / 1000)).padStart(7), k));
  // The heaviest leaf's ancestry.
  const top = [...counts.entries()].filter(([id]) => !/^\((idle|program|garbage collector)\)/.test(byId.get(id).callFrame.functionName)).sort((a, b) => b[1] - a[1])[0];
  if (top) { let id = top[0]; const chain = []; while (id && chain.length < 14) { chain.push(label(byId.get(id))); id = parent.get(id); } console.log('heaviest stack:\n  ' + chain.join('\n  ')); }
  await b.close();
})();

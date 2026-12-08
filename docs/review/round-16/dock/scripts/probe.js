// Quick probe: the hero dock at one size; prints what the dock shows and saves a JPEG.
// W=1440 H=900 Q='?x=1' OUT=file.jpg node probe.js
const { chromium } = require('playwright');
(async () => {
  const W = +(process.env.W || 1440), H = +(process.env.H || 900);
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: W, height: H } });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  if (process.env.SETUP) await p.addInitScript((s) => localStorage.setItem('kaleo-dock-setup-v1', s), process.env.SETUP);
  await p.goto(`http://localhost:${process.env.PORT || 3382}/${process.env.Q || ''}`, { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  const info = await p.evaluate(() => {
    const bar = document.querySelector('#top .kdock');
    const r = bar?.getBoundingClientRect();
    const g = (n) => { const e = bar?.querySelector(`[data-g="${n}"]`); if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.right)]; };
    return {
      bar: r && [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      apps: [...(bar?.querySelectorAll('[data-k="app"]') || [])].map((e) => e.getAttribute('data-dock-item')),
      widgets: [...(bar?.querySelectorAll('[data-k="widget"]') || [])].map((e) => e.getAttribute('data-dock-item') + (e.querySelector('[class*="w-"]') ? '' : '')),
      tiles: [...(bar?.querySelectorAll('[data-tile],[data-part]') || [])].map((e) => (e.getAttribute('data-tile') || e.getAttribute('data-part')) + ':' + Math.round(e.getBoundingClientRect().width)),
      groups: { apps: g('apps'), widgets: g('widgets'), tray: g('tray') },
      ink: bar?.getAttribute('data-leg-ink'),
    };
  });
  console.log(JSON.stringify(info));
  if (process.env.OUT) await p.screenshot({ path: process.env.OUT, type: 'jpeg', quality: 80 });
  await b.close();
})();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  const box = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return Math.round(r.left); }, sel);
  // 1. Glass style pill slides from Clear to Solid.
  const pill = '#top .tray span.absolute.inset-0';
  const x0 = await box(pill);
  await p.click('#top .tray button:has-text("Solid")');
  const xs = [];
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(40); xs.push(await box(pill)); }
  await p.waitForTimeout(600);
  console.log('glass pill x:', x0, '->', xs.join(','), '-> end', await box(pill));
  // 2. Scene keys pill slides Desktop -> 5.
  const kp = '#top .hc-seg-pill';
  const k0 = await box(kp);
  await p.keyboard.press('Alt+5');
  const ks = [];
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(40); ks.push(await box(kp)); }
  await p.waitForTimeout(800);
  console.log('scene pill x:', k0, '->', ks.join(','), '-> end', await box(kp));
  // 3. Parking: right after a switch, far sections parked; none near; all released later.
  await p.keyboard.press('Alt+2');
  await p.waitForTimeout(80);
  const park1 = await p.evaluate(() => { const all = [...document.querySelectorAll('.experience > main > *, .experience > footer')]; return { parked: all.filter((e) => e.classList.contains('is-parked')).length, total: all.length, nearParked: all.filter((e) => e.classList.contains('is-parked') && e.getBoundingClientRect().top < innerHeight * 1.5).length }; });
  await p.waitForTimeout(2500);
  const park2 = await p.evaluate(() => document.querySelectorAll('.is-parked').length);
  console.log('parking right after switch:', JSON.stringify(park1), '| parked 2.5 s later:', park2);
  // 4. Dock edit: enter edit mode, remove the second app; a neighbour should animate (transform during the move).
  await p.keyboard.press('Alt+0'); await p.waitForTimeout(1200);
  await p.click('#top .kdock button:has-text("Edit")'); await p.waitForTimeout(900);
  const before = await p.evaluate(() => [...document.querySelectorAll('#top .kdock [data-k="app"]')].map((e) => e.dataset.dockItem));
  const rm = (await p.$$('#top .kdock [data-k="app"] .remove-badge'))[1];
  let moved = 'no remove button';
  if (rm) {
    await rm.click();
    const tf = [];
    for (let i = 0; i < 14; i++) { await p.waitForTimeout(40); tf.push(await p.evaluate(() => { return [...document.querySelectorAll('#top .kdock [data-k="app"]')].slice(1, 4).map((e) => getComputedStyle(e).transform.replace(/matrix\(1, 0, 0, 1, /, 'tx(')).join(' '); })); }
    moved = tf.join(' | ');
  }
  console.log('dock apps before', before.join(','), '\n  neighbour transform during remove:', moved);
  await b.close();
})();

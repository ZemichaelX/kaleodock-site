// Every element with a backdrop-filter: on screen or not, and where (hero part / section).
const { chromium } = require('playwright');
(async () => {
  const gl = !!process.env.GL;
  const b = await chromium.launch(gl ? { headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/${gl ? '?glassguard=off' : '?nogl=1'}`, { waitUntil: 'load' });
  await p.waitForTimeout(gl ? 6000 : 3500);
  const r = await p.evaluate(() => {
    const out = { glass: document.documentElement.dataset.glass, total: 0, onScreen: 0, hero: 0, heroOn: 0, offScreen: 0, parked: 0, list: {} };
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      const bf = cs.backdropFilter || cs.webkitBackdropFilter;
      if (!bf || bf === 'none') continue;
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      out.total++;
      const r = el.getBoundingClientRect();
      const on = r.bottom > 0 && r.top < innerHeight && r.width > 0 && r.height > 0;
      const inHero = !!el.closest('#top');
      if (on) out.onScreen++; else out.offScreen++;
      if (inHero) { out.hero++; if (on) out.heroOn++; }
      if (el.closest('.is-parked')) out.parked++;
      const sec = inHero ? '#top' : el.closest('main > *') ? `section ${[...document.querySelectorAll('main > *')].indexOf(el.closest('main > *'))}` : el.closest('header') ? 'nav' : 'other';
      const k = `${sec} ${on ? 'ON ' : 'off'} ${el.tagName}.${String(el.className).split(' ').slice(0, 3).join('.')} | ${bf.slice(0, 40)}`;
      out.list[k] = (out.list[k] || 0) + 1;
    }
    return out;
  });
  const { list, ...sum } = r;
  console.log(JSON.stringify(sum));
  for (const [k, n] of Object.entries(list).sort()) console.log(String(n).padStart(3), k);
  await b.close();
})();

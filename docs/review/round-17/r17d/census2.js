const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  await p.keyboard.press('Alt+2'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const exp = document.querySelector('.experience');
    const styled = (el) => { let n = 0; const walk = (e) => { const cs = getComputedStyle(e); if (cs.display === 'none') return; if (e.closest('.is-parked') && e !== e.closest('.is-parked')) return; n++; for (const c of e.children) walk(c); }; walk(el); return n; };
    const out = [];
    const top = document.querySelector('#top');
    out.push(['ALL .experience (not parked, not display:none)', styled(exp)]);
    for (const c of exp.children) out.push([`exp > ${c.tagName}.${String(c.className).split(' ')[0]}`, styled(c)]);
    for (const c of exp.querySelector(':scope > main').children) { const r = c.getBoundingClientRect(); out.push([`  main > ${c.tagName}#${c.id}.${String(c.className).slice(0, 40)} parked=${c.classList.contains('is-parked')} top=${Math.round(r.top)} h=${Math.round(r.height)}`, styled(c)]); }
    const desk = top?.querySelector('.desktop');
    if (desk) for (const c of desk.children) out.push([`  .desktop > ${c.tagName}.${String(c.className).slice(0, 50)}`, styled(c)]);
    for (const sel of ['.kdock', '.island, .isl', '.kit-desk', '.hero-col', '.hk-keys', '.tray', '.scene-hint', '.edit-tray', '.qs-panel', '.td-toast']) { const e = top?.querySelector(sel); if (e) out.push([`  #top ${sel}`, styled(e)]); }
    return out.filter((x) => x[1] > 0);
  });
  for (const [k, n] of r) console.log(String(n).padStart(5), k);
  await b.close();
})();

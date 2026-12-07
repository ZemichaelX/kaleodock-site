// Round 14 (owner item 2): hero column, Scene keys, hint and dock at short laptop heights; gaps in px. PORT = a build with NEXT_PUBLIC_LOOPS_FORM_URL set.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ headless: false });
 for (const [w,h] of (process.env.SIZES||'1366x768,1440x800,1536x816,1440x900,1920x1080').split(',').map(s=>s.split('x').map(Number))) {
  const c = await b.newContext({viewport:{width:w,height:h}}); const p = await c.newPage();
  await p.goto(`http://localhost:${process.env.PORT||3206}/`, { waitUntil: 'load' }); await p.waitForTimeout(+(process.env.WAIT||4500));
  const r = await p.evaluate(() => { const R=(el)=>{ if(!el) return null; const b=el.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right)}; };
    const pills=[...document.querySelectorAll('#top .site-pill')].map(R); const pb = pills.length? Math.max(...pills.map(x=>x.b)) : null;
    return { island: R(document.querySelector('#top [data-island], #top .island')), h1: R(document.querySelector('#top h1')), card: R(document.querySelector('#top .hero-card-wrap')), pillsBottom: pb, keys: R(document.querySelector('#top .hk-keys')), hint: R(document.querySelector('#top .scene-hint')), signup: R(document.querySelector('#top .hi-card')), dock: R(document.querySelector('#top [aria-label="Dock"]')), kit: R(document.querySelector('#top .kit-desk')), h1size: getComputedStyle(document.querySelector('#top h1')).fontSize };
  });
  console.log(`${w}x${h}`, JSON.stringify(r), 'gap pills->keys', r.keys&&r.pillsBottom? r.keys.t - r.pillsBottom : '-', 'gap keys->dock', r.keys&&r.dock? r.dock.t - r.keys.b : '-');
  await p.screenshot({ path: `/tmp/hero-${w}x${h}.png` });
  await c.close(); }
 await b.close(); })();

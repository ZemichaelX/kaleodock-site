// Right after three quick Scene switches, wheel down the whole page: in every animation frame,
// is any parked section (content-visibility: hidden, so blank) on screen? Also long frames.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  for (const k of [3, 5, 2]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(250); }
  await p.evaluate(() => { window.__blank = 0; window.__frames = []; let last = performance.now(); const f = (t) => { window.__frames.push(t - last); last = t; for (const el of document.querySelectorAll('.is-parked')) { const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { window.__blank++; break; } } if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.mouse.move(700, 450);
  for (let i = 0; i < 70; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(60); }
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => { window.__stop = true; const f = window.__frames.slice(2); return { framesWithBlank: window.__blank, frames: f.length, over33: f.filter((x) => x > 33).length, max: Math.round(Math.max(...f)), y: Math.round(scrollY), parkedLeft: document.querySelectorAll('.is-parked').length }; });
  console.log(JSON.stringify(r));
  await b.close();
})();

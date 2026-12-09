// The legibility inks after each switch must match the previous build: every element's
// data-leg-ink / data-leg-mix / data-leg-split and the html tone attributes, per Scene.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const grab = async (port) => {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await p.route('**/api.open-meteo.com/**', (x) => x.abort());
    await p.goto(`http://localhost:${port}/?nogl=1`, { waitUntil: 'load' });
    await p.waitForTimeout(4000);
    const out = {};
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) {
      await p.keyboard.press(`Alt+${k}`);
      await p.waitForTimeout(400);
      const early = await p.evaluate(() => [...document.querySelectorAll('[data-leg-ink],[data-leg-split]')].map((e) => `${e.className.toString().split(' ')[0]}:${e.dataset.legInk || ''}${e.hasAttribute('data-leg-mix') ? '+mix' : ''}${e.dataset.legSplit ?? ''}`).join('|') + ` html:${document.documentElement.dataset.wallTone}/${document.documentElement.dataset.wallVeil}`);
      await p.waitForTimeout(2600);
      const late = await p.evaluate(() => [...document.querySelectorAll('[data-leg-ink],[data-leg-split]')].map((e) => `${e.className.toString().split(' ')[0]}:${e.dataset.legInk || ''}${e.hasAttribute('data-leg-mix') ? '+mix' : ''}${e.dataset.legSplit ?? ''}`).join('|') + ` html:${document.documentElement.dataset.wallTone}/${document.documentElement.dataset.wallVeil}`);
      out[k] = { early, late };
    }
    return out;
  };
  const a = await grab(3410), z = await grab(3411);
  const diff = (x, y) => { const A = x.split('|'), Z = y.split('|'); const onlyA = A.filter((v) => !Z.includes(v)), onlyZ = Z.filter((v) => !A.includes(v)); return `before-only [${onlyA.join(', ')}] after-only [${onlyZ.join(', ')}]`; };
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) console.log(`Alt+${k}: settled ${a[k].late === z[k].late ? 'same' : diff(a[k].late, z[k].late)}\n        400ms ${a[k].early === z[k].early ? 'same' : diff(a[k].early, z[k].early)}`);
  await b.close();
})();

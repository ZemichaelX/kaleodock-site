// Which code reads layout during Scene switching: wraps layout-reading APIs and groups calls by stack.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const B of (process.env.PORTS || '3202,3204').split(',').map(Number)) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.addInitScript(() => {
      window.__on = false; window.__reads = {};
      const rec = (name) => { if (!window.__on) return; const st = (new Error().stack || '').split('\n').slice(2, 12).map((l) => l.trim().replace(/https?:\/\/[^/]+\/_next\/static\/chunks\//, '')).join(' < '); const k = name + ' | ' + st; window.__reads[k] = (window.__reads[k] || 0) + 1; };
      const wrapM = (proto, m) => { const o = proto[m]; proto[m] = function (...a) { if (window.__on && m === 'getBoundingClientRect' && /measureViewportBox/.test(new Error().stack)) { const st = new Error().stack; const k = 'FRAMER ' + (/updateSnapshot/.test(st) ? 'snapshot ' : 'layout ') + (this.tagName + '.' + String(this.className).slice(0, 70) + ' [' + (this.dataset?.dockItem || '') + ']'); window.__reads[k] = (window.__reads[k] || 0) + 1; return o.apply(this, a); } rec(m); return o.apply(this, a); }; };
      const wrapG = (proto, g) => { const d = Object.getOwnPropertyDescriptor(proto, g); if (!d) return; Object.defineProperty(proto, g, { ...d, get() { rec(g); return d.get.call(this); } }); };
      wrapM(Element.prototype, 'getBoundingClientRect'); wrapM(Element.prototype, 'getClientRects');
      ['offsetWidth', 'offsetHeight', 'offsetLeft', 'offsetTop'].forEach((g) => wrapG(HTMLElement.prototype, g));
      ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight', 'scrollLeft', 'scrollTop'].forEach((g) => wrapG(Element.prototype, g));
      const gcs = window.getComputedStyle; window.getComputedStyle = function (...a) { rec('getComputedStyle'); return gcs.apply(this, a); };
    });
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${B}/?nogl=1`, { waitUntil: 'load' });
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(900); }
    await p.waitForTimeout(2000);
    await p.evaluate(() => { window.__on = true; });
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    const r = await p.evaluate(() => { window.__on = false; return Object.entries(window.__reads).sort((a, b) => b[1] - a[1]); });
    console.log('==', B, 'total', r.reduce((s, x) => s + x[1], 0));
    for (const [k, n] of r.slice(0, 25)) console.log(String(n).padStart(6), k.slice(0, 900));
    await c.close();
  }
  await b.close();
})();

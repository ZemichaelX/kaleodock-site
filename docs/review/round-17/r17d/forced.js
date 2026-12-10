// Which code forces layout during Scene switches: wraps every layout-reading API, times each
// call (a forced style/layout makes the read itself slow) and sums the time by stack.
// CPU throttled 4x. 16 switches after a warm pass. PORT, GL=1, CSS env as usual.
const { chromium } = require('playwright');
(async () => {
  const gl = !!process.env.GL;
  const b = await chromium.launch(gl ? { headless: !process.env.HEADFUL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await p.addInitScript(() => {
    window.__on = false; window.__r = {};
    const rec = (name, el, ms) => {
      if (!window.__on) return;
      const st = (new Error().stack || '').split('\n').slice(3, 11).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/_next\/static\/chunks\//, '').replace(/\(([^)]*)\)/, '$1')).join(' < ');
      const tag = el && el.tagName ? `${el.tagName}.${String(el.className || '').slice(0, 40)}` : '';
      const k = `${name} ${tag} | ${st}`;
      const a = (window.__r[k] ||= { n: 0, ms: 0, max: 0 }); a.n++; a.ms += ms; a.max = Math.max(a.max, ms);
    };
    const wrapM = (proto, m) => { const o = proto[m]; proto[m] = function (...a) { const t = performance.now(); const r = o.apply(this, a); rec(m, this, performance.now() - t); return r; }; };
    const wrapG = (proto, g) => { const d = Object.getOwnPropertyDescriptor(proto, g); if (!d) return; Object.defineProperty(proto, g, { ...d, get() { const t = performance.now(); const r = d.get.call(this); rec(g, this, performance.now() - t); return r; } }); };
    wrapM(Element.prototype, 'getBoundingClientRect'); wrapM(Element.prototype, 'getClientRects');
    ['offsetWidth', 'offsetHeight', 'offsetLeft', 'offsetTop'].forEach((g) => wrapG(HTMLElement.prototype, g));
    ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight', 'scrollLeft', 'scrollTop'].forEach((g) => wrapG(Element.prototype, g));
    const gcs = window.getComputedStyle; window.getComputedStyle = function (el, ...a) { const t = performance.now(); const r = gcs.call(this, el, ...a); rec('getComputedStyle', el, performance.now() - t); return r; };
    const iw = Object.getOwnPropertyDescriptor(window, 'innerHeight');
    // innerWidth/innerHeight don't force layout; scrollY doesn't either. Not wrapped.
  });
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/${gl ? '?glassdebug&glassguard=off' : '?nogl=1'}${process.env.Q || ''}`, { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
  await p.waitForTimeout(3000);
  await p.evaluate(() => { window.__on = true; });
  for (let r = 0; r < 2; r++) for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
  const r = await p.evaluate(() => { window.__on = false; return Object.entries(window.__r).sort((a, b) => b[1].ms - a[1].ms); });
  console.log('total read time', Math.round(r.reduce((s, x) => s + x[1].ms, 0)), 'ms over', r.reduce((s, x) => s + x[1].n, 0), 'reads');
  for (const [k, v] of r.slice(0, +(process.env.TOP || 18))) console.log(`${String(Math.round(v.ms)).padStart(6)}ms n=${String(v.n).padStart(4)} max=${Math.round(v.max)}  ${k.slice(0, 600)}`);
  await b.close();
})();

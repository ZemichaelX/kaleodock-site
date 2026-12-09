// Cost of restyling after one root token changes: for each token, write two alternating
// values on .experience and force a style recalc (getComputedStyle of a deep element), 40
// times, median ms. Off-screen sections parked as in a switch (is-parked).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.route('**/api.open-meteo.com/**', (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(3500);
  const r = await p.evaluate((tokens) => {
    const root = document.querySelector('.experience');
    for (const el of document.querySelectorAll('.experience > main > *:not(#top), .experience > footer')) el.classList.add('is-parked');
    const deep = document.querySelector('#top .kdock .td-tile') || document.querySelector('#top');
    const out = {};
    for (const [name, a, b] of tokens) {
      const t = [];
      const orig = root.style.getPropertyValue(name);
      for (let i = 0; i < 40; i++) {
        root.style.setProperty(name, i % 2 ? a : b);
        const s = performance.now();
        getComputedStyle(deep).color;
        t.push(performance.now() - s);
      }
      if (orig) root.style.setProperty(name, orig); else root.style.removeProperty(name);
      getComputedStyle(deep).color;
      t.sort((x, y) => x - y);
      out[name] = Math.round(t[20] * 100) / 100;
    }
    const attrs = [['html', 'data-scene', 'desktop', 'game'], ['html', 'data-wall-tone', 'light', 'dark'], ['html', 'data-wall-veil', 'near', 'far'], ['.experience', 'data-ink', 'dark', 'light'], ['.experience', 'data-page-tone', 'dark', 'light'], ['#top .desktop', 'data-scene-in', 'a', 'b'], ['#top .desktop', 'data-wall-ink', 'dark', 'light'], ['html', 'data-wall-clash', '', null]];
    for (const [sel, at, a, b] of attrs) {
      const el = sel === 'html' ? document.documentElement : document.querySelector(sel);
      if (!el) { out['attr ' + sel + ' ' + at] = 'missing'; continue; }
      const orig = el.getAttribute(at);
      const t = [];
      for (let i = 0; i < 40; i++) {
        const v = i % 2 ? a : b;
        if (v === null) el.removeAttribute(at); else el.setAttribute(at, v);
        const s = performance.now(); getComputedStyle(deep).color; t.push(performance.now() - s);
      }
      if (orig === null) el.removeAttribute(at); else el.setAttribute(at, orig);
      getComputedStyle(deep).color;
      t.sort((x, y) => x - y);
      out['attr ' + sel + ' ' + at] = Math.round(t[20] * 100) / 100;
    }
    out.elements = document.querySelectorAll('.experience *').length;
    return out;
  }, [['--zz-unused', '1', '2'], ['--accent', '#2D62C9', '#FF5A36'], ['--accent-ink', '#F4F1EA', '#1A0B08'], ['--kd-accent-chip', '#2A5BBA', '#FF5A36'], ['--ink', '#16181b', '#f4f1ea'], ['--ink-rgb', '22 24 27', '244 241 234'], ['--lx', '0.4', '-0.4'], ['--light-angle', '30deg', '160deg'], ['--page', '#ece8de', '#101214'], ['--dg-bright', '1.35', '0.8']]);
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();

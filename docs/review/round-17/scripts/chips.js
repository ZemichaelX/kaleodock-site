// Round 17 (design rules round 22): accent/chip in the contrast check.
//
// 1. The token: each Scene's --kd-accent-chip and --kd-accent-on as the page writes them
//    (Alt+0..7 on /), against the design table, and accent/on on accent/chip >= 5.6:1.
// 2. Every chip on the page: each element filled with var(--kd-accent-chip) (or the
//    widget frame's --wf-chip) that carries text, its text colour against that fill
//    (both opaque, so no pixels needed). Home in every Scene, with the dock's wallpaper
//    picker open; /widgets, /wallpapers, /terms, /thanks. Text needs 4.5:1 (the token
//    promises 5.6).
//
// Usage: node chips.js [port] > chips.json   (SCHEME=dark for a dark system)
const { chromium } = require('playwright');
const PORT = process.argv[2] || 3411;
const SCHEME = process.env.SCHEME === 'dark' ? 'dark' : 'light';
const TABLE = { desktop: '#2A5BBA', focus: '#1B6A5D', game: '#FF5A36', stream: '#9CC72F', chill: '#DE6E4F', night: '#F2B45A', code: '#8D7EF6', create: '#EA6093' };
const IDS = Object.keys(TABLE);

function collect() {
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; };
  const probe = document.createElement('span');
  const resolve = (el, v) => { probe.style.background = v; el.appendChild(probe); const c = getComputedStyle(probe).backgroundColor; probe.remove(); return c; };
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const bg = cs.backgroundColor;
    if (!bg || bg === 'rgba(0, 0, 0, 0)') continue;
    const chip = resolve(el, 'var(--kd-accent-chip)');
    const wf = resolve(el, 'var(--wf-chip, var(--kd-accent-chip))');
    if (bg !== chip && bg !== wf) continue;
    // The text it carries: its own, or a child's laid over it (the pill behind a label).
    let host = el;
    let text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    const r = el.getBoundingClientRect();
    // Dots, bars and switches share the fill but carry no text: a chip is at least 12 x 12.
    if (r.width < 12 || r.height < 12) continue;
    if (!text) {
      // Text inside the chip (a label span in it).
      const d = [...el.querySelectorAll('*')].find((x) => [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      if (d) { host = d; text = d.textContent.trim(); }
    }
    if (!text && cs.position === 'absolute' && el.parentElement) {
      // A fill laid under its label (the Scene keys' and glass styles' moving pill): the
      // parent's own label, when the fill covers the parent.
      const pr = el.parentElement.getBoundingClientRect();
      const label = [...el.parentElement.children].find((x) => x !== el && x.textContent.trim());
      if (label && r.width >= pr.width * 0.8 && r.height >= pr.height * 0.8) { host = label; text = label.textContent.trim(); }
      else if (!label && el.parentElement.textContent.trim() && r.width >= pr.width * 0.8) { host = el.parentElement; text = el.parentElement.textContent.trim(); }
    }
    if (!text) continue;
    const fg = parse(getComputedStyle(host).color);
    const b = parse(bg);
    // Text colour with alpha over the opaque fill.
    const mix = fg.slice(0, 3).map((c, i) => c * fg[3] + b[i] * (1 - fg[3]));
    const a = L(mix), z = L(b);
    const ratio = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
    out.push({ text: text.slice(0, 24), cls: (el.className?.toString() || el.tagName).slice(0, 48), bg, color: getComputedStyle(host).color, ratio: Math.round(ratio * 100) / 100 });
  }
  return out;
}

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', colorScheme: SCHEME });
  const p = await c.newPage();
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  const report = { scheme: SCHEME, tokens: [], pages: [] };
  await p.goto(`http://localhost:${PORT}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  for (let k = 0; k < 8; k++) {
    await p.keyboard.press(`Alt+${k}`);
    await p.waitForTimeout(1400);
    const tok = await p.evaluate(() => { const e = document.querySelector('.experience') || document.documentElement; const s = getComputedStyle(e); return { chip: s.getPropertyValue('--kd-accent-chip').trim(), on: s.getPropertyValue('--kd-accent-on').trim(), scene: document.documentElement.dataset.scene }; });
    report.tokens.push({ ...tok, expected: TABLE[IDS[k]], match: tok.chip.toUpperCase() === TABLE[IDS[k]] });
    const items = await p.evaluate(collect);
    // The dock's wallpaper picker open too (its category chips).
    let picker = [];
    if (await p.$('.kdock .wpk-btn')) { await p.click('.kdock .wpk-btn'); await p.waitForTimeout(1200); picker = await p.evaluate(collect); await p.keyboard.press('Escape'); await p.waitForTimeout(600); }
    report.pages.push({ page: `/ ${IDS[k]}`, items: [...items, ...picker.filter((x) => /wpk/.test(x.cls))] });
  }
  for (const path of ['/widgets', '/wallpapers', '/terms', '/thanks']) {
    await p.goto(`http://localhost:${PORT}${path}?nogl=1`, { waitUntil: 'load' });
    await p.waitForTimeout(2500);
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
    await p.waitForTimeout(800);
    report.pages.push({ page: path, items: await p.evaluate(collect) });
  }
  await b.close();
  const all = report.pages.flatMap((x) => x.items.map((i) => ({ ...i, page: x.page })));
  report.summary = { chips: all.length, below45: all.filter((i) => i.ratio < 4.5).length, below56: all.filter((i) => i.ratio < 5.6).length, lowest: all.sort((a, z) => a.ratio - z.ratio).slice(0, 5), tokensMatch: report.tokens.every((t) => t.match) };
  console.log(JSON.stringify(report, null, 1));
})();

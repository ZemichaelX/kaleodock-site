// Round 16, hero desk cards: a copy of docs/review/round-15/scripts/contrast.js (same configs,
// same measurement: 10th percentile contrast of each text run and icon against the pixels
// behind it, text 4.5:1, icons 3:1) that also tags every item inside a hero desk card
// (#top .kit-w) and reports each card's lowest text and icon, and its failures.
// Round 15: automated contrast check of the hero's first screen (1440x900, CSS glass).
// For each configuration (a Scene and a glass option, or one of the six hard wallpapers
// from Figma 454:25591 picked on Desktop), it records every visible text run and icon,
// renders the same screen again with text and icons hidden, and measures each one
// against the pixels behind it: the contrast at the 10th percentile of its box (so a
// few stray pixels don't count, but a busy patch does). Text needs 4.5:1, icons 3:1.
// Usage: node contrast.js [port] > report.json   (PORT 3202 by default)
const { chromium } = require('playwright');
const PORT = process.argv[2] || process.env.PORT || 3202;
const IDS = ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'];
const STYLES = ['Clear', 'Prism', 'Frost', 'Solid'];
const HARD = [['classics/02', 'Glass petals light'], ['abstract/01', 'Silk'], ['night/01', 'Night ribbons'], ['abstract/04', 'Copper flow'], ['game/01', 'Game ribbons'], ['glass/01', 'Pebble']];

const configs = [];
// The wallpaper picker open over the hard wallpapers (and the bright Blue window the owner flagged).
for (const [pick, name] of [...HARD, ['classics/03', 'Blue window']]) configs.push({ scene: 'desktop', key: 0, style: 'Clear', pick, picker: true, label: `${name} (Desktop) / Clear / picker open` });
for (const style of STYLES) {
  for (let k = 0; k < 8; k++) configs.push({ scene: IDS[k], key: k, style, pick: null, label: `${IDS[k]} / ${style}` });
  for (const [pick, name] of HARD) configs.push({ scene: 'desktop', key: 0, style, pick, label: `${name} (Desktop) / ${style}` });
}

async function run(b, cfg) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  if (cfg.pick) await c.addInitScript(([s, p]) => localStorage.setItem('kaleo:wallpaper-picks:v1', JSON.stringify({ [s]: p })), [cfg.scene, cfg.pick]);
  const p = await c.newPage();
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.goto(`http://localhost:${PORT}/?nogl=1`, { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  if (cfg.key) { await p.keyboard.press(`Alt+${cfg.key}`); await p.waitForTimeout(1500); }
  if (cfg.style !== 'Clear') { await p.click(`#top .tray button:has-text("${cfg.style}")`); await p.waitForTimeout(800); }
  if (cfg.picker) { await p.click('.kdock .wpk-btn'); await p.waitForTimeout(1500); }
  else await p.mouse.move(2, 450);
  await p.waitForTimeout(1500);
  const items = await p.evaluate(() => {
    const out = [];
    const vis = (el) => {
      let o = 1;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.visibility === 'hidden' || cs.display === 'none') return 0;
        o *= +cs.opacity;
      }
      return o;
    };
    // rgb()/rgba() in 0..255, or color(srgb r g b / a) in 0..1 (what color-mix() computes to).
    const parse = (c) => {
      const m = c.replace(/^color\(srgb/, '').match(/[\d.]+(e-?\d+)?/g).map(Number);
      const k = c.startsWith('color(') ? 255 : 1;
      return [m[0] * k, m[1] * k, m[2] * k, m.length > 3 ? m[3] : 1];
    };
    const name = (el) => (el.closest('[aria-label]')?.getAttribute('aria-label') || '').slice(0, 30);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || el.closest('.sr-only, [aria-hidden="true"] .sr-only, script, style, noscript')) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' && cs.clip !== 'auto') continue;
      const op = vis(el);
      if (op < 0.05) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) {
        if (q.width < 2 || q.height < 4 || q.bottom < 0 || q.top > 900 || q.right < 0 || q.left > 1440) continue;
        // Only what is on top at its centre: text under an open panel, or scrolled out of a clipped row, isn't seen.
        const hit = document.elementFromPoint(Math.min(1439, q.left + q.width / 2), Math.min(899, q.top + q.height / 2));
        if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;
        // Text only partly inside a scrolling row (under its fade edge) is the row's cue that
        // there is more; it is measured once scrolled in, not here.
        let clipped = false;
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          const ov = getComputedStyle(a).overflowX;
          if (ov === 'auto' || ov === 'scroll' || ov === 'hidden') {
            const b = a.getBoundingClientRect();
            if (q.left < b.left - 1 || q.right > b.right + 1) clipped = true;
            break;
          }
        }
        if (clipped) continue;
        const [cr, cg, cb, ca] = parse(cs.color);
        out.push({ kind: 'text', card: el.closest('.kit-w')?.getAttribute('aria-label') || null, text: t.slice(0, 40), where: name(el), rect: [q.left, q.top, q.width, q.height], color: [cr, cg, cb, ca * op], size: parseFloat(cs.fontSize) });
      }
    }
    for (const s of document.querySelectorAll('svg')) {
      const q = s.getBoundingClientRect();
      if (q.width < 8 || q.width > 32 || q.height > 32 || q.bottom < 0 || q.top > 900) continue;
      if (s.closest('[aria-hidden="true"]') && !s.closest('button, a, .site-pill, .tray, .kit-w, .kdock, .topnav, .isl, .hi-card')) continue;
      const op = vis(s);
      if (op < 0.05) continue;
      const hit = document.elementFromPoint(Math.min(1439, q.left + q.width / 2), Math.min(899, q.top + q.height / 2));
      if (!hit || !(hit === s || s.contains(hit) || hit.contains(s) || s.parentElement?.contains(hit))) continue;
      const cs = getComputedStyle(s);
      // A glyph with its own fill (an app tile's glyph) is measured in that colour.
      const own = s.getAttribute('fill');
      const [cr, cg, cb, ca] = parse(own && /^#|^rgb/.test(own) ? (own.startsWith('#') ? `rgb(${parseInt(own.slice(1, 3), 16)}, ${parseInt(own.slice(3, 5), 16)}, ${parseInt(own.slice(5, 7), 16)})` : own) : cs.color);
      out.push({ kind: 'icon', card: s.closest('.kit-w')?.getAttribute('aria-label') || null, text: '(icon)', where: name(s), rect: [q.left, q.top, q.width, q.height], color: [cr, cg, cb, ca * op] });
    }
    return out;
  });
  await p.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; caret-color: transparent !important; text-shadow: none !important; -webkit-text-fill-color: transparent !important; } svg { visibility: hidden !important; }' });
  await p.waitForTimeout(400);
  const shot = (await p.screenshot()).toString('base64');
  const results = await p.evaluate(async ({ shot, items }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + shot;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = img.width;
    cv.height = img.height;
    const x = cv.getContext('2d');
    x.drawImage(img, 0, 0);
    const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    return items.map((it) => {
      const [l, t, w, h] = it.rect.map(Math.round);
      const x0 = Math.max(0, l), y0 = Math.max(0, t), x1 = Math.min(cv.width, l + w), y1 = Math.min(cv.height, t + h);
      if (x1 <= x0 || y1 <= y0) return null;
      const d = x.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      const [fr, fg, fb, fa] = it.color;
      const cs = [];
      for (let i = 0; i < d.length; i += 4) {
        // The text colour composited over this background pixel.
        const r = fr * fa + d[i] * (1 - fa), g = fg * fa + d[i + 1] * (1 - fa), b = fb * fa + d[i + 2] * (1 - fa);
        const a = L(r, g, b), bg = L(d[i], d[i + 1], d[i + 2]);
        cs.push((Math.max(a, bg) + 0.05) / (Math.min(a, bg) + 0.05));
      }
      cs.sort((p, q) => p - q);
      return { ...it, contrast: +cs[Math.floor(cs.length * 0.1)].toFixed(2) };
    }).filter(Boolean);
  }, { shot, items });
  await c.close();
  return results;
}

(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = [];
  const only = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
  for (const cfg of configs) {
    if (only && !only.test(cfg.label)) continue;
    const res = await run(b, cfg);
    const text = res.filter((r) => r.kind === 'text');
    const icons = res.filter((r) => r.kind === 'icon');
    const fails = res.filter((r) => r.contrast < (r.kind === 'text' ? 4.5 : 3));
    const low = (arr) => arr.reduce((m, r) => (r.contrast < m.contrast ? r : m), { contrast: 99 });
    const lt = low(text), li = low(icons);
    const cards = {};
    for (const r of res.filter((r) => r.card)) {
      const k = r.card;
      cards[k] ??= { texts: 0, icons: 0, minText: 99, minTextAt: '', minIcon: 99, fails: [] };
      const cc = cards[k];
      if (r.kind === 'text') { cc.texts++; if (r.contrast < cc.minText) { cc.minText = r.contrast; cc.minTextAt = r.text; } }
      else { cc.icons++; if (r.contrast < cc.minIcon) cc.minIcon = r.contrast; }
      if (r.contrast < (r.kind === 'text' ? 4.5 : 3)) cc.fails.push({ kind: r.kind, text: r.text, contrast: r.contrast });
    }
    const heroFails = Object.values(cards).reduce((a, c) => a + c.fails.length, 0);
    process.stderr.write(`  hero cards: ${Object.entries(cards).map(([k, c]) => `${k} ${c.texts}t min ${c.minText} (${c.minTextAt}), ${c.icons}i min ${c.minIcon}`).join(' | ')}; ${heroFails} below\n`);
    report.push({ label: cfg.label, heroCards: cards, heroFails, texts: text.length, icons: icons.length, minText: lt.contrast, minTextAt: `${lt.text} ${lt.where}`.trim(), minIcon: li.contrast, minIconAt: li.where, fails: fails.map((f) => ({ kind: f.kind, text: f.text, where: f.where, contrast: f.contrast, rect: f.rect.map(Math.round) })) });
    process.stderr.write(`${cfg.label}: ${text.length} texts (min ${lt.contrast}), ${icons.length} icons (min ${li.contrast}), ${fails.length} below\n`);
  }
  await b.close();
  console.log(JSON.stringify(report, null, 1));
})();

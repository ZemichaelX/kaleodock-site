// Round 17: round 16's checker (docs/review/round-16/scripts/contrast.js) with the viewport
// as a setting: VIEWPORT=1280x720 node contrast.js 3412, SCHEME=dark for a dark system, and the
// owner's round 17 wallpapers
// in the matrix and the sweep (see WALLS below).
//
// Round 16: automated contrast check of the hero's first screen at 1440x900, extended from
// round 15 (docs/review/round-15/scripts/contrast.js) to the dock and the Scene keys over
// every wallpaper.
//
// Two sets of configurations:
//  1. The round 15 matrix (full screen): every Scene in each glass option, the six hard
//     wallpapers from Figma 454:25591 picked on Desktop in each glass option, the picker
//     open over them and over Blue window. 63 runs.
//  2. The wallpaper sweep (the dock and the Scene keys only): Desktop's own painting and
//     every wallpaper in the site's list (public/painted/manifest.json, the hidden ones
//     excluded) picked on Desktop, in Clear. Every light or mixed one (a light wallpaper
//     in wallpaperTones.json, or the dock or keys measured with dark ink or mixed) runs
//     again in Prism, Frost and Solid.
//
// For each run it records every visible text run and glyph (SVG, or a masked glyph drawn
// in its background colour) with its colour, renders the same screen again with those
// hidden, and measures each against the pixels behind it: the contrast at the 10th
// percentile of its box. Text needs 4.5:1, glyphs 3:1.
//
// Round 16 also skips, inside each box, the cells something else covers (a 12 x 6 grid of hit
// tests): an open panel's edge across a widget's number is not that number's background.
// The report counts these partly covered items ("partial") and gives each one's visible share.
//
// Usage: node contrast.js [port] > report.json   (PORT 3397 by default)
//   ONLY=<regex>   run only the labels that match
//   SET=matrix|sweep   run one set
//   GL=1   WebGL glass (no ?nogl=1); run under xvfb-run, headful, SwiftShader
const { chromium } = require('playwright');
const path = require('path');
const PORT = process.argv[2] || process.env.PORT || 3397;
const GL = !!process.env.GL;
// Round 17: the viewport, VIEWPORT=1280x720 (1440x900 by default).
const [VW, VH] = (process.env.VIEWPORT || '1440x900').split('x').map(Number);
// Round 17: SCHEME=dark runs with the system in dark mode (the Desktop's night pair).
const SCHEME = process.env.SCHEME === 'dark' ? 'dark' : 'light';
const IDS = ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'];
const STYLES = ['Clear', 'Prism', 'Frost', 'Solid'];
const HARD = [['classics/02', 'Glass petals light'], ['abstract/01', 'Silk'], ['desktop/four-petals-night', 'Four petals at night'], ['abstract/04', 'Copper flow'], ['game/red-blades', 'Red blades'], ['glass/01', 'Pebble']];
const HIDDEN = new Set(['cities/02', 'cities/06']);
const root = path.resolve(__dirname, '../../../..');
const manifest = require(path.join(root, 'public/painted/manifest.json'));
const tones = require(path.join(root, 'src/lib/wallpaperTones.json'));
const WALLS = [];
for (const [cat, arr] of Object.entries(manifest)) arr.forEach((w, i) => {
  const id = `${cat}/${String(i + 1).padStart(2, '0')}`;
  if (!HIDDEN.has(id)) WALLS.push([id, w.name, tones[`/painted/${id}.webp`]?.tone]);
});

// Round 17: the owner's wallpapers (src/lib/wallpapers.ts, OWN_SETS) in the sweep too: the
// Desktop set and each Scene's own one, picked on Desktop. Two of round 16's hard wallpapers
// were in the painted Scene sets this round removed (night/01, game/01); the matrix uses
// Four petals at night and Red blades in their place.
for (const [id, name, tone] of [['desktop/four-petals-night', 'Four petals at night', 'dark'], ['desktop/glass-sunrise', 'Glass sunrise', 'light'], ['focus/sage-stones', 'Sage stones', 'light'], ['game/red-blades', 'Red blades', 'dark'], ['stream/lime-discs', 'Lime discs', 'dark'], ['chill/apricot-glass', 'Apricot glass', 'light'], ['night/amber-crescent', 'Amber crescent', 'dark'], ['code/glass-cubes', 'Glass cubes', 'dark'], ['create/blush-loop', 'Blush loop', 'light']]) WALLS.push([id, name, tone]);

const matrix = [];
for (const [pick, name] of [...HARD, ['classics/03', 'Blue window']]) matrix.push({ scene: 'desktop', key: 0, style: 'Clear', pick, picker: true, label: `${name} (Desktop) / Clear / picker open` });
for (const style of STYLES) {
  for (let k = 0; k < 8; k++) matrix.push({ scene: IDS[k], key: k, style, pick: null, label: `${IDS[k]} / ${style}` });
  for (const [pick, name] of HARD) matrix.push({ scene: 'desktop', key: 0, style, pick, label: `${name} (Desktop) / ${style}` });
}
const sweepOf = (style) => [[null, 'Desktop own', 'light'], ...WALLS].map(([pick, name, tone]) => ({ scene: 'desktop', key: 0, style, pick, tone, dockOnly: true, label: `sweep: ${pick || 'own'} ${name} / ${style}` }));

const SCOPE = ['#top .kdock', '#top .hk-keys'];

async function run(b, cfg) {
  const c = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: SCHEME });
  if (cfg.pick) await c.addInitScript(([s, p]) => localStorage.setItem('kaleo:wallpaper-picks:v1', JSON.stringify({ [s]: p })), [cfg.scene, cfg.pick]);
  const p = await c.newPage();
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.goto(`http://localhost:${PORT}/${GL ? '' : '?nogl=1'}`, { waitUntil: 'load' });
  await p.waitForTimeout(GL ? 4000 : 2500);
  if (cfg.key) { await p.keyboard.press(`Alt+${cfg.key}`); await p.waitForTimeout(1500); }
  if (cfg.style !== 'Clear') { await p.click(`#top .tray button:has-text("${cfg.style}")`); await p.waitForTimeout(800); }
  if (cfg.picker) { await p.click('.kdock .wpk-btn'); await p.waitForTimeout(1500); }
  else await p.mouse.move(2, VH / 2);
  await p.waitForTimeout(1500);
  const state = await p.evaluate(() => {
    const at = (s) => { const el = document.querySelector(s); return el ? `${el.dataset.legInk || '-'}${el.hasAttribute('data-leg-mix') ? '+mix' : ''}` : null; };
    const parts = [...document.querySelectorAll('#top .kdock [data-leg-part]')].map((el) => `${el.dataset.legPart}:${el.dataset.legInk || '-'}${el.hasAttribute('data-leg-mix') ? '+mix' : ''}`);
    return { dock: at('#top .kdock'), keys: at('#top .hk-keys'), parts: parts.join(' ') };
  });
  const items = await p.evaluate((scope) => {
    const out = [];
    const inScope = (el) => !scope || scope.some((s) => el.closest(s.replace('#top ', '')) && el.closest('#top'));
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
    const zone = (el) => (el.closest('.hk-keys') ? 'keys' : el.closest('.kdock') ? 'dock' : 'page');
    // Round 16: the part of a box something else covers (an open panel's edge across it) is not
    // its background: a 12 x 6 grid of hit tests marks the cells where the item itself is on top.
    const MX = 12, MY = 6;
    const maskOf = (q, own) => {
      const m = [];
      let seen = 0;
      for (let j = 0; j < MY; j++)
        for (let i = 0; i < MX; i++) {
          const h = document.elementFromPoint(Math.min(1439, q.left + ((i + 0.5) * q.width) / MX), Math.min(899, q.top + ((j + 0.5) * q.height) / MY));
          const on = !!h && own(h);
          m.push(on ? 1 : 0);
          seen += on;
        }
      return seen === MX * MY ? null : m;
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || el.closest('.sr-only, [aria-hidden="true"] .sr-only, script, style, noscript')) continue;
      if (!inScope(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' && cs.clip !== 'auto') continue;
      const op = vis(el);
      if (op < 0.05) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) {
        if (q.width < 2 || q.height < 4 || q.bottom < 0 || q.top > innerHeight || q.right < 0 || q.left > innerWidth) continue;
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
        const mask = maskOf(q, (h) => h === el || el.contains(h) || h.contains(el));
        out.push({ kind: 'text', zone: zone(el), text: t.slice(0, 40), where: name(el), rect: [q.left, q.top, q.width, q.height], color: [cr, cg, cb, ca * op], size: parseFloat(cs.fontSize), mask });
      }
    }
    let gi = 0;
    const glyph = (s, color) => {
      const q = s.getBoundingClientRect();
      if (q.width < 8 || q.width > 32 || q.height > 32 || q.bottom < 0 || q.top > innerHeight) return;
      if (s.closest('[aria-hidden="true"]') && !s.closest('button, a, .site-pill, .tray, .kit-w, .kdock, .topnav, .isl, .hi-card, .hk-keys')) return;
      if (!inScope(s)) return;
      const op = vis(s);
      if (op < 0.05) return;
      const hit = document.elementFromPoint(Math.min(1439, q.left + q.width / 2), Math.min(899, q.top + q.height / 2));
      if (!hit || !(hit === s || s.contains(hit) || hit.contains(s) || s.parentElement?.contains(hit))) return;
      // Only the glyphs measured are hidden for the background pass (a battery's liquid stays).
      s.setAttribute('data-cc-i', String(gi++));
      const [cr, cg, cb, ca] = parse(color);
      const mask = maskOf(q, (h) => h === s || s.contains(h) || h.contains(s) || !!s.parentElement?.contains(h));
      out.push({ kind: 'icon', zone: zone(s), text: '(icon)', where: name(s), rect: [q.left, q.top, q.width, q.height], color: [cr, cg, cb, ca * op], mask });
    };
    for (const s of document.querySelectorAll('svg')) {
      // The battery's liquid is a fill, not a glyph.
      if (s.closest('.td-liquid')) continue;
      const cs = getComputedStyle(s);
      // A glyph with its own fill (an app tile's glyph) is measured in that colour.
      const own = s.getAttribute('fill');
      glyph(s, own && /^#|^rgb/.test(own) ? (own.startsWith('#') ? `rgb(${parseInt(own.slice(1, 3), 16)}, ${parseInt(own.slice(3, 5), 16)}, ${parseInt(own.slice(5, 7), 16)})` : own) : cs.color);
    }
    // Masked glyphs (a tray icon drawn as a mask over its colour): measured in their background colour.
    for (const s of document.querySelectorAll('#top .kdock span, #top .hk-keys span')) {
      const cs = getComputedStyle(s);
      const mi = cs.maskImage || cs.webkitMaskImage;
      if (!mi || mi === 'none') continue;
      glyph(s, cs.backgroundColor);
    }
    return out;
  }, cfg.dockOnly ? SCOPE : null);
  await p.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; caret-color: transparent !important; text-shadow: none !important; -webkit-text-fill-color: transparent !important; } [data-cc-i] { visibility: hidden !important; }' });
  await p.waitForTimeout(GL ? 900 : 400);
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
      const bw = x1 - x0;
      for (let i = 0; i < d.length; i += 4) {
        if (it.mask) {
          // Pixels in a covered cell of the item's own box are skipped.
          const px = x0 + ((i / 4) % bw), py = y0 + Math.floor(i / 4 / bw);
          const ci = Math.min(11, Math.max(0, Math.floor(((px - it.rect[0]) / it.rect[2]) * 12)));
          const cj = Math.min(5, Math.max(0, Math.floor(((py - it.rect[1]) / it.rect[3]) * 6)));
          if (!it.mask[cj * 12 + ci]) continue;
        }
        // The text colour composited over this background pixel.
        const r = fr * fa + d[i] * (1 - fa), g = fg * fa + d[i + 1] * (1 - fa), b = fb * fa + d[i + 2] * (1 - fa);
        const a = L(r, g, b), bg = L(d[i], d[i + 1], d[i + 2]);
        cs.push((Math.max(a, bg) + 0.05) / (Math.min(a, bg) + 0.05));
      }
      if (!cs.length) return null;
      cs.sort((p, q) => p - q);
      const vis = it.mask ? +(it.mask.reduce((a, b) => a + b, 0) / it.mask.length).toFixed(2) : 1;
      return { ...it, mask: undefined, visible: vis, contrast: +cs[Math.floor(cs.length * 0.1)].toFixed(2) };
    }).filter(Boolean);
  }, { shot, items });
  await c.close();
  return { results, state };
}

function summarize(cfg, res, state) {
  const text = res.filter((r) => r.kind === 'text');
  const icons = res.filter((r) => r.kind === 'icon');
  const fails = res.filter((r) => r.contrast < (r.kind === 'text' ? 4.5 : 3));
  const low = (arr) => arr.reduce((m, r) => (r.contrast < m.contrast ? r : m), { contrast: 99 });
  const lt = low(text), li = low(icons);
  const dk = res.filter((r) => r.zone !== 'page');
  const dt = low(dk.filter((r) => r.kind === 'text')), di = low(dk.filter((r) => r.kind === 'icon'));
  return {
    label: cfg.label, set: cfg.dockOnly ? 'sweep' : 'matrix', style: cfg.style, pick: cfg.pick, tone: cfg.tone, gl: GL, state,
    texts: text.length, icons: icons.length,
    dockKeysTexts: dk.filter((r) => r.kind === 'text').length, dockKeysIcons: dk.filter((r) => r.kind === 'icon').length,
    minText: lt.contrast, minTextAt: `${lt.text || ''} ${lt.where || ''}`.trim(), minIcon: li.contrast, minIconAt: li.where,
    minDockKeysText: dt.contrast, minDockKeysTextAt: `${dt.text || ''} ${dt.where || ''}`.trim(), minDockKeysIcon: di.contrast, minDockKeysIconAt: di.where,
    ...(process.env.DUMP ? { items: res.map((r) => `${r.kind} ${r.zone} ${r.contrast} ${r.text} | ${r.where} @${r.rect.map(Math.round).join(',')}`) } : {}),
    partial: res.filter((r) => r.visible < 1).map((r) => ({ kind: r.kind, zone: r.zone, text: r.text, where: r.where, contrast: r.contrast, visible: r.visible })),
    fails: fails.map((f) => ({ kind: f.kind, zone: f.zone, text: f.text, where: f.where, contrast: f.contrast, visible: f.visible, rect: f.rect.map(Math.round) })),
  };
}

(async () => {
  const b = await chromium.launch(GL ? { headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : { headless: true });
  const report = [];
  const only = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
  const set = process.env.SET;
  const go = async (cfg) => {
    if (only && !only.test(cfg.label)) return null;
    const { results, state } = await run(b, cfg);
    const s = summarize(cfg, results, state);
    report.push(s);
    process.stderr.write(`${cfg.label} [dock ${state.dock}, keys ${state.keys}${state.parts ? `, ${state.parts}` : ''}]: ${s.texts} texts (min ${s.minText}), ${s.icons} icons (min ${s.minIcon}), ${s.fails.length} below, ${s.partial.length} partly covered${s.fails.length ? ' ' + JSON.stringify(s.fails.slice(0, 4)) : ''}\n`);
    return s;
  };
  if (set !== 'sweep') for (const cfg of matrix) await go(cfg);
  if (set !== 'matrix') {
    const again = [];
    for (const cfg of sweepOf('Clear')) {
      const s = await go(cfg);
      // Light and mixed: a light wallpaper, or the dock or keys measured dark-ink or mixed.
      if (s && (cfg.tone === 'light' || /dark|mix/.test(`${s.state.dock} ${s.state.keys} ${s.state.parts}`))) again.push(cfg);
    }
    for (const style of ['Prism', 'Frost', 'Solid']) for (const cfg of again) await go({ ...cfg, style, label: cfg.label.replace('/ Clear', `/ ${style}`) });
  }
  await b.close();
  console.log(JSON.stringify(report, null, 1));
})();

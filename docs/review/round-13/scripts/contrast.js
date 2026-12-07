// Round 12 item 1: every widget and panel on a wallpaper, six Scenes, screenshots and worst text contrast.
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:3202'; const TAG = process.env.TAG || 'after';
const E = `/tmp/claude-0/r13/ev/${TAG}`; fs.mkdirSync(E, { recursive: true });
const ALLS = [['desktop', '0'], ['focus', '1'], ['game', '2'], ['night', '5'], ['code', '6'], ['create', '7']];
const SCENES = process.env.SCENES ? ALLS.filter(([n]) => process.env.SCENES.split(',').includes(n)) : ALLS;
const PART = (x) => !process.env.PARTS || process.env.PARTS.split(',').includes(x);
const EXTRA_CSS = process.env.CSS || '';
const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const cr = (a, b) => { const x = [L(a), L(b)].sort((p, q) => q - p); return (x[0] + 0.05) / (x[1] + 0.05); };
async function measure(p, sel, name, scene, out) {
  const n = await p.locator(sel).count();
  for (let i = 0; i < n; i++) {
    // A glass layer that is only the fill (absolute, inset 0, Try it's GlassFill) holds no text itself: measure the panel it fills.
    const loc = await p.locator(sel).nth(i).evaluateHandle((e) => { const has = (r) => [...r.querySelectorAll('*')].some((x) => [...x.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())); return !has(e) && getComputedStyle(e).position === 'absolute' && e.parentElement && has(e.parentElement) ? e.parentElement : e; });
    const box = await loc.boundingBox(); if (!box || box.width < 30 || box.height < 20) continue;
    const vp = p.viewportSize(); if (box.y < 0 || box.y + box.height > vp.height || box.x < 0 || box.x + box.width > vp.width) continue;
    const tag = `${name}${n > 1 ? '-' + (i + 1) : ''}`;
    const pad = 14; const clip = { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: Math.min(vp.width - Math.max(0, box.x - pad), box.width + 2 * pad), height: Math.min(vp.height - Math.max(0, box.y - pad), box.height + 2 * pad) };
    // Animations hold still while this surface is measured (a pulsing dot would read as changed glyph pixels).
    await p.evaluate(() => document.getAnimations().forEach((an) => { const t = an.effect?.getComputedTiming?.(); if (t && t.iterations === Infinity) { an.__held = 1; an.pause(); } }));
    await p.waitForTimeout(50);
    const shotA = await p.screenshot({ path: `${E}/${tag}-${scene}.png`, clip });
    const info = await loc.evaluate((root, k) => {
      const cs = getComputedStyle(root);
      const els = [...root.querySelectorAll('*')].filter((e) => (e.classList.contains('mo-roll') || ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && !e.parentElement.closest('.mo-roll'))) && !e.closest(k.ex))
        .map((e) => { const q = e.getBoundingClientRect(); const st = getComputedStyle(e); let op = 1; for (let a = e; a && a !== root.parentElement; a = a.parentElement) op *= +getComputedStyle(a).opacity; return { e, label: (e.classList.contains('mo-roll') ? (e.querySelector('.sr-only')?.textContent || '') : e.textContent).trim().slice(0, 18), x: q.left, y: q.top, w: q.width, h: q.height, color: st.color, op }; })
        .filter((t) => t.w > 2 && t.h > 2 && t.op > 0.05);
      els.forEach((t, j) => t.e.setAttribute('data-ct', k.k + '-' + j));
      return { bg: cs.backgroundColor, blur: cs.backdropFilter, targets: els.map(({ e, ...r }) => r) };
    }, { k: tag, ex: process.env.INCL_ON ? '.clock-colon, .sr-only' : '.clock-colon, .btn-primary, .sr-only, [class*="accent"], .is-active, .is-on, [aria-checked="true"], [aria-pressed="true"]' });
    const hideTag = await p.addStyleTag({ content: `[data-ct^="${tag}-"], [data-ct^="${tag}-"] *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}` });
    await p.waitForTimeout(150);
    const shotB = await p.screenshot({ clip });
    // Only text that is really on screen counts: hiding it must change its pixels (hidden layers, clipped digits and fading copies don't).
    // The background is read under the glyphs only (the pixels that change), so a dot or icon in the same box doesn't count as background.
    const res = await p.evaluate(async ({ a, b, clip, targets }) => {
      const load = async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, cv.width, cv.height); };
      const A = await load(a), B = await load(b); const sx = A.width / clip.width;
      const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const cr = (p, q) => { const x = [L(p), L(q)].sort((m, n) => n - m); return (x[0] + 0.05) / (x[1] + 0.05); };
      const out = [];
      for (const t of targets) {
        const x0 = Math.max(0, Math.floor((t.x - clip.x) * sx)), y0 = Math.max(0, Math.floor((t.y - clip.y) * sx)), x1 = Math.min(A.width, Math.ceil((t.x + t.w - clip.x) * sx)), y1 = Math.min(A.height, Math.ceil((t.y + t.h - clip.y) * sx));
        let n = 0, changed = 0; const bgs = [];
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * A.width + x) * 4; n++; const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]); if (d > 60) { changed++; bgs.push([B.data[i], B.data[i + 1], B.data[i + 2]]); } }
        if (!n || changed / n < 0.03) continue;
        const m = t.color.match(/[\d.]+/g).map(Number); const isSrgb = /color\(srgb/.test(t.color); const rgb = isSrgb ? m.slice(0, 3).map((v) => v * 255) : m.slice(0, 3); const al = (m[3] ?? 1) * t.op;
        const rr = bgs.map((bg) => cr([0, 1, 2].map((k) => rgb[k] * al + bg[k] * (1 - al)), bg)).sort((p, q) => p - q);
        out.push([t.label, rr[Math.floor(rr.length * 0.05)]]);
      }
      return out;
    }, { a: shotA.toString('base64'), b: shotB.toString('base64'), clip, targets: info.targets });
    let worst = [null, 99];
    for (const [label, v] of res) if (v < worst[1]) worst = [label, v];
    await p.evaluate((tag) => document.querySelectorAll(`[data-ct^="${tag}-"]`).forEach((e) => e.removeAttribute('data-ct')), tag);
    await hideTag.evaluate((n) => n.remove());
    await p.evaluate(() => document.getAnimations().forEach((an) => { if (an.__held) { an.__held = 0; an.play(); } }));
    out.push({ surface: tag, scene, bg: info.bg, blur: info.blur, worst: worst[0], ratio: +worst[1].toFixed(2) });
    console.log(`${TAG} ${scene.padEnd(8)} ${tag.padEnd(14)} ${worst[1].toFixed(2)}:1 "${worst[0]}"  bg ${info.bg}  ${info.blur}`);
  }
}
// Round 13: the signup's text on every Scene: the hero form on its glass card, Pricing's and the footer's.
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const out = [];
  const ALL8 = [['desktop', '0'], ['focus', '1'], ['game', '2'], ['stream', '3'], ['chill', '4'], ['night', '5'], ['code', '6'], ['create', '7']];
  for (const [scene, key] of ALL8.filter(([s]) => !process.env.ONLY || process.env.ONLY.split(',').includes(s))) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/?glassdebug&glassguard=off', { waitUntil: 'load' }); if (EXTRA_CSS) await p.addStyleTag({ content: EXTRA_CSS }); await p.waitForTimeout(1500);
    if (key !== '0') await p.keyboard.press('Alt+' + key);
    for (let k = 0; k < 40 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(200);
    await p.mouse.move(5, 430); await p.waitForTimeout(2500);
    await measure(p, '[data-launch-form="hero"]', 'signup-hero', scene, out);
    for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(50); }
    await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
    await p.evaluate(() => document.querySelector('[data-launch-form="pricing"]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1200);
    await measure(p, '[data-launch-form="pricing"]', 'signup-pricing', scene, out);
    await p.evaluate(() => document.querySelector('[data-launch-form="footer"]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1200);
    await measure(p, '[data-launch-form="footer"]', 'signup-footer', scene, out);
    await c.close();
  }
  fs.writeFileSync(`${E}/results.json`, JSON.stringify(out, null, 1));
  const f = out.filter((x) => x.ratio < 4.5);
  console.log(`measured ${out.length}, below 4.5: ${f.length}, lowest ${Math.min(...out.map((x) => x.ratio))}`);
  f.forEach((x) => console.log('  FAIL', x.scene, x.surface, x.ratio, x.worst));
  await b.close();
})();

// Round 12 item 1: every widget and panel on a wallpaper, six Scenes, screenshots and worst text contrast.
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:3202'; const TAG = process.env.TAG || 'after';
const E = `/tmp/claude-0/r12/ev/${TAG}`; fs.mkdirSync(E, { recursive: true });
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
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  { const c = await b.newContext(); const p = await c.newPage(); await p.goto(BASE + '/?glassdebug&glassguard=off'); await p.waitForTimeout(4000); await c.close(); }
  const out = [];
  for (const [scene, key] of SCENES) {
    const c = await b.newContext({ viewport: { width: 1536, height: 864 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/?glassdebug&glassguard=off', { waitUntil: 'load' }); if (EXTRA_CSS) await p.addStyleTag({ content: EXTRA_CSS }); await p.waitForTimeout(1500);
    if (key !== '0') await p.keyboard.press('Alt+' + key);
    for (let k = 0; k < 40 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(200);
    // Three widgets on the hero desktop, as a visitor puts them there: Edit, Shift+Enter on each in the tray, Done; then spread into a column.
    await p.locator('.kdock button', { hasText: 'Edit' }).first().click(); await p.waitForTimeout(1200);
    for (const w of ['System', 'Today', 'Weather']) { const t = p.locator(`.tray-tile[aria-label^="${w} widget"]`).first(); if (await t.count()) { await t.focus(); await p.keyboard.press('Shift+Enter'); await p.waitForTimeout(400); } }
    await p.locator('button', { hasText: 'Done' }).first().click(); await p.waitForTimeout(800);
    await p.evaluate(() => { const k = 'kaleo-dock-setup-v1'; const st = JSON.parse(localStorage.getItem(k)); for (const l of Object.values(st.layouts)) l.overlays = l.overlays.map((o, i) => ({ ...o, x: 1144, y: 136 + i * 200, size: 'M' })); localStorage.setItem(k, JSON.stringify(st)); });
    await p.reload({ waitUntil: 'load' }); if (EXTRA_CSS) await p.addStyleTag({ content: EXTRA_CSS }); await p.waitForTimeout(1200);
    if (key !== '0') await p.keyboard.press('Alt+' + key);
    for (let k = 0; k < 40 && (await p.evaluate(() => document.documentElement.dataset.glass)) !== 'webgl'; k++) await p.waitForTimeout(200);
    await p.mouse.move(5, 430); await p.waitForTimeout(2500);
    await measure(p, '.desktop .kwidget', 'hero-widget', scene, out);
    // The dock's Quick Settings panel.
    await p.locator('.qs-btn').first().click(); await p.waitForTimeout(900);
    await measure(p, '.qs-panel[data-open]', 'hero-qs-panel', scene, out);
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    if (!PART('sections')) { await c.close(); continue; }
    // Mount the sections: scroll through.
    for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(60); }
    await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
    // Before and after: all Kaleo side (drag the divider to the left edge).
    await p.evaluate(() => document.querySelector('#compare').scrollIntoView({ block: 'center' })); await p.waitForTimeout(3500);
    const fb = await p.locator('#compare [data-has-dock]').boundingBox();
    await p.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2); await p.mouse.down(); await p.mouse.move(fb.x + 2, fb.y + fb.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(600);
    await measure(p, '#compare .kwidget', 'compare-widget', scene, out);
    // Useful every day: the Control Center panel on its wallpaper.
    await p.evaluate(() => document.querySelector('#everyday .dg-panel, #everyday .demo-glass').scrollIntoView({ block: 'center' })); await p.waitForTimeout(900);
    await measure(p, '#everyday .sec-wall .demo-glass', 'everyday-cc-panel', scene, out);
    await c.close();
  }
  // Try it: the page stays on Desktop (as most visitors have it) and only the desk switches Scene (the owner's case: Code's desk on a Desktop page).
  if (PART('try')) {
    const c = await b.newContext({ viewport: { width: 1536, height: 864 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/?glassdebug&glassguard=off', { waitUntil: 'load' }); if (EXTRA_CSS) await p.addStyleTag({ content: EXTRA_CSS }); await p.waitForTimeout(1500);
    for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(60); }
    await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
    await p.evaluate(() => document.querySelector('#try').scrollIntoView({ block: 'start' })); await p.waitForTimeout(2000);
    const ctl = p.locator('[data-demo-control]'); if (/Pause/.test((await ctl.getAttribute('aria-label')) || '')) await ctl.click();
    await p.locator('#try [role=tab]', { hasText: 'Scenes' }).click(); await p.waitForTimeout(1200);
    for (const [scene, key] of (process.env.TRY_ALL ? ALLS : SCENES)) {
      await p.locator(`[data-demo="skey-${key}"]`).first().click({ timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(1300);
      await p.evaluate(() => document.querySelector('#try [role=tabpanel]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(700);
      await measure(p, '#try .kwidget', 'tryit-widget', scene, out);
      await measure(p, '#try .dm-glass', 'tryit-panel', scene, out);
    }
    // The desk's own Control Center panel and the edit tray (Code), opened by their chapters.
    await p.locator(`[data-demo="skey-6"]`).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1000);
    for (const tab of ['Control Center', 'Edit']) {
      await p.locator('#try [role=tab]', { hasText: tab }).click(); await p.waitForTimeout(4500);
      if (/Pause/.test((await ctl.getAttribute('aria-label')) || '')) await ctl.click();
      await p.evaluate(() => document.querySelector('#try [role=tabpanel]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(700);
      // Open the panel as a visitor does: a real click on the desk dock's status icons or its Edit button.
      await p.locator('#try [role=tabpanel] button', { has: p.locator('xpath=self::*[@aria-label="' + (tab === 'Edit' ? 'Edit the dock' : 'Quick settings') + '"]') }).first().click().catch(() => p.locator(`#try [role=tabpanel] button[aria-label="${tab === 'Edit' ? 'Edit the dock' : 'Quick settings'}"]`).click());
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${E}/tryit-${tab === 'Edit' ? 'edit' : 'cc'}-open.png` });
      await measure(p, '#try .dm-glass', `tryit-${tab === 'Edit' ? 'edit' : 'cc'}-panel`, 'code-desk', out);
      await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    }
    await c.close();
  }
  // Scene previews (phones and reduced motion show them): 390.
  if (PART('preview')) for (const [scene, key] of SCENES) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/?nogl=1', { waitUntil: 'load' }); await p.waitForTimeout(1200);
    if (key !== '0') await p.keyboard.press('Alt+' + key); await p.waitForTimeout(1200);
    await p.evaluate(() => document.querySelector('#scenes, .preview-glass')?.scrollIntoView({ block: 'start' }));
    await p.waitForTimeout(1500);
    const pv = await p.locator('.preview-glass').count();
    if (pv) { await p.evaluate(() => document.querySelector('.preview-glass').closest('[data-ink]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(800); await measure(p, '.preview-glass', 'scene-preview', scene, out); }
    await c.close();
  }
  fs.writeFileSync(`${E}/results.json`, JSON.stringify(out, null, 1));
  await b.close();
})();

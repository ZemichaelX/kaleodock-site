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
// Round 13 follow-up: the Island anywhere shows only now playing, the timer, charging, app launched and Do Not Disturb.
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const MOMENT_TEXT = { 'Now playing': null, 'Focus timer': /^\d+:\d\d (Focus|Paused)$/, Charging: /^Charging\s*82%$/, 'Timer done': /^Timer done\s*25 min$/, 'Do Not Disturb': /^Do Not Disturb on\s*alerts held$/, 'App launched': /^Discord\s*Launched$/ };
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const out = [];
  // 1. The hero Island, every Scene (1440).
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/?glassdebug&glassguard=off', { waitUntil: 'load' }); await p.waitForTimeout(2000);
    const want = { desktop: 'music', focus: 'timer+held', game: 'music', stream: 'dnd', chill: 'music', night: 'quiet', code: 'music', create: 'timer' };
    for (const [k, id] of ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'].entries()) {
      await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(3000);
      const t = await p.evaluate(() => document.querySelector('button.island').innerText.replace(/\s+/g, ' ').trim());
      const art = await p.evaluate(() => !!document.querySelector('button.island [data-lead] canvas, button.island [data-lead] img, button.island [data-lead] span[style*="background"], button.island [data-lead] div'));
      const ok = { music: /^[A-Z][^|]+$/.test(t) && !/Focus|Paused|Disturb|Quiet|CPU|feat\/|Export|FPS|GPU|watching/.test(t), 'timer+held': /^(Focus|Paused) \d+:\d\d Notifications held$/.test(t), timer: /^(Focus|Paused) \d+:\d\d$/.test(t), dnd: t === 'Do Not Disturb on alerts held', quiet: t === 'Quiet until 07:00' }[want[id]];
      check(`hero Island, ${id}: ${want[id]}`, ok, JSON.stringify(t));
      await measure(p, 'button.island', 'hero-island', id, out);
    }
    await c.close(); }
  // 2. The Island moments tile: six moments, by click, each fits its pill; contrast on every Scene.
  for (const [k, id] of ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'].entries()) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/?glassdebug&glassguard=off', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    if (k) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1200); }
    for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(40); }
    await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
    const tabs = p.locator('[role=tablist][aria-label="Island moments"] [role=tab]');
    await tabs.first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(800);
    const labels = await tabs.allInnerTexts();
    if (k === 0) check('moments tile: Now playing, Focus timer, Charging, Timer done, Do Not Disturb, App launched', JSON.stringify(labels.map((l) => l.trim())) === JSON.stringify(Object.keys(MOMENT_TEXT)), labels.join(' | '));
    for (const label of labels.map((l) => l.trim())) {
      await tabs.filter({ hasText: label }).click(); await p.waitForTimeout(900);
      const g = await p.evaluate(() => {
        const box = document.querySelector('[role=tabpanel] .demo-glass').parentElement; const r = box.getBoundingClientRect();
        const row = [...box.children].find((x) => x.matches('span.absolute:not(.demo-glass)') && getComputedStyle(x).opacity > 0.9) || box.querySelector('span.absolute:not(.demo-glass)');
        const kids = [...row.children].map((x) => x.getBoundingClientRect());
        const sc = parseFloat(getComputedStyle(box.closest('.origin-center')).scale) || 1;
        return { text: row.innerText.replace(/\s+/g, ' ').trim(), padL: (kids[0].left - r.left) / sc, padR: (r.right - kids[kids.length - 1].right) / sc, minGap: Math.min(...kids.slice(1).map((q, j) => (q.left - kids[j].right) / sc)), overflow: row.scrollWidth - row.clientWidth };
      });
      if (k === 0) {
        const re = MOMENT_TEXT[label];
        check(`moments tile, ${label}: text`, re ? re.test(g.text) : g.text.length > 3, JSON.stringify(g.text));
        check(`moments tile, ${label}: fits its pill, balanced`, g.overflow <= 0 && g.minGap >= 9.5 && g.minGap <= 14 && g.padL >= 8.5 && g.padR >= 8.5, `padL ${g.padL.toFixed(1)} padR ${g.padR.toFixed(1)} min gap ${g.minGap.toFixed(1)}`);
      }
      await measure(p, '[role=tabpanel] .demo-glass ~ span.absolute', `moment-${label.replace(/\s+/g, '-').toLowerCase()}`, id, out);
    }
    await c.close();
  }
  const low = out.filter((x) => x.ratio < 4.5);
  check(`Island contrast (hero Island 8 Scenes, moments tile 8 Scenes x 6 moments): ${out.length} measured, all AA`, low.length === 0, low.map((x) => `${x.scene} ${x.surface} ${x.ratio} ${x.worst}`).join('; ') + ` lowest ${Math.min(...out.map((x) => x.ratio))}`);
  // 3. Try it, Island chapter: paused song, play, timer, Timer done, Dismiss; a Scene switch goes straight to the Scene's moment.
  { const c = await b.newContext({ viewport: { width: 1536, height: 864 } }); const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(40); }
    await p.waitForFunction(() => !document.querySelector('[data-deferred]'), null, { timeout: 20000 });
    await p.evaluate(() => document.querySelector('#try').scrollIntoView({ block: 'start' })); await p.waitForTimeout(1500);
    const ctl = p.locator('[data-demo-control]'); if (/Pause/.test((await ctl.getAttribute('aria-label')) || '')) await ctl.click();
    await p.locator('#try [role=tab]', { hasText: 'Island' }).click(); await p.waitForTimeout(1200);
    const pill = () => p.evaluate(() => document.querySelector('#try [data-demo="island"]')?.innerText.replace(/\s+/g, ' ').trim());
    const cap = await p.evaluate(() => document.querySelector('#try')?.innerText || '');
    check('Try it caption: "... your focus timer, and Timer done when it ends."', /your focus timer, and Timer done when it ends\./.test(cap) && !/reminder/.test(cap));
    check('Try it, Desktop: the Island holds the song, paused', /Paused$/.test(await pill() || ''), await pill());
    await p.locator('#try [data-demo="w-music"]').click(); await p.waitForTimeout(1200);
    check('play: the Island shows the song playing', !/Paused/.test(await pill() || '') && (await pill() || '').length > 3, await pill());
    await p.locator('#try [data-demo="w-timer"]').click(); await p.waitForTimeout(1200);
    check('timer: the Island shows the focus timer', /^Focus \d+:\d\d/.test(await pill() || ''), await pill());
    // Timer done arrives on its own in the app; the chapter's script plays it: press play and wait for it.
    await ctl.click(); let seen = '';
    for (let i = 0; i < 40 && !/Timer done/.test(seen); i++) { await p.waitForTimeout(300); seen = (await pill()) || ''; }
    await p.waitForTimeout(900); seen = (await pill()) || '';
    check('the chapter plays Timer done', /^Timer done 25 min Dismiss$/.test(seen), JSON.stringify(seen));
    await p.screenshot({ path: '/tmp/claude-0/r13/ev/try-timer-done.png', clip: await p.locator('#try [data-demo="island"]').boundingBox().then((r) => ({ x: r.x - 40, y: r.y - 20, width: r.width + 80, height: r.height + 40 })) });
    if (/Pause/.test((await ctl.getAttribute('aria-label')) || '')) await ctl.click();
    await p.waitForTimeout(400);
    if (/Timer done/.test((await pill()) || '')) { await p.locator('#try [data-demo="dismiss"]').click(); await p.waitForTimeout(1000); }
    check('Dismiss hands the Island back', !/Timer done/.test((await pill()) || ''), await pill());
    await p.locator('#try [role=tab]', { hasText: 'Scenes' }).click(); await p.waitForTimeout(1000);
    for (const [key, id] of [[6, 'code'], [7, 'create'], [3, 'stream']]) {
      await p.locator(`#try [data-demo="skey-${key}"]`).first().click(); await p.waitForTimeout(500);
      const t1 = await pill(); await p.waitForTimeout(1200); const t2 = await pill();
      check(`Try it, ${id}: no Scene-name moment after the switch`, !/Alt/.test(t1 || '') && !/Alt/.test(t2 || ''), `${JSON.stringify(t1)} then ${JSON.stringify(t2)}`);
    }
    await c.close(); }
  fs.writeFileSync('/tmp/claude-0/r13/ev/islands.json', JSON.stringify({ results, contrast: out }, null, 1));
  console.log(`${results.filter((r) => r.ok).length}/${results.length} pass`);
  await b.close();
})();

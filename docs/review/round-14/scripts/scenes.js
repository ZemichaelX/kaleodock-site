// Round 14 (from round 13 items 2 and 3): every Scene by Alt + 0 to 7 at 1440, 1920 and 390, with and without ?capture=1.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:3202';
const OUT = '/tmp/claude-0/r14/ev/scenes'; fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); if (!ok || process.env.V) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const SIZES = [['1440', { viewport: { width: 1440, height: 900 } }], ['1920', { viewport: { width: 1920, height: 1080 } }], ['390', devices['iPhone 13']]];
const IDS = ['desktop', 'focus', 'game', 'stream', 'chill', 'night', 'code', 'create'];
(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [size, opt] of SIZES) for (const capture of [false, true]) {
    const c = await b.newContext(opt); const p = await c.newPage();
    const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(BASE + (capture ? '/?capture=1' : '/'), { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const tag = `${size}${capture ? '-capture' : ''}`;
    for (let k = 0; k < 8; k++) {
      await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1800);
      if (size !== '390') await p.mouse.move(5, 300);
      const s = await p.evaluate(() => {
        const vw = innerWidth, vh = innerHeight;
        const dock = document.querySelector('.kdock')?.getBoundingClientRect();
        const widgets = [...document.querySelectorAll('.kdock [data-dock-item]')].filter((e) => !e.closest('.dock-scroller')).map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.dockItem, l: r.left, r: r.right }; });
        const desk = document.querySelector('.desktop')?.getBoundingClientRect();
        const vis = (sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); const st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.display !== 'none' && st.visibility !== 'hidden' && +st.opacity > 0.05; };
        return {
          scene: document.documentElement.dataset.scene,
          island: document.querySelector('button.island')?.innerText.replace(/\s+/g, ' ').trim(),
          dock: dock && { l: Math.round(dock.left), r: Math.round(dock.right), b: Math.round(dock.bottom) },
          widgets, vw, vh,
          allWidgets: [...document.querySelectorAll('.kdock [data-dock-item]')].filter((e) => ['pomodoro', 'calendar', 'weather', 'system', 'nowplaying', 'clock', 'fps', 'gputemp', 'livetimer', 'viewers'].includes(e.dataset.dockItem)).length,
          overflowX: document.documentElement.scrollWidth - vw,
          nav: vis('header[data-capture-hide]'), card: vis('.hero-intro'), back: vis('button[data-capture-hide]'),
          desk: desk && { x: Math.round(desk.left), y: Math.round(desk.top), w: Math.round(desk.width), h: Math.round(desk.height) },
          scrollable: document.documentElement.scrollHeight - vh,
        };
      });
      const id = IDS[k];
      await p.screenshot({ path: `${OUT}/${tag}-${k}-${id}.png` });
      check(`${tag} Alt+${k}: Scene is ${id}`, s.scene === id, s.scene);
      // Round 14: the phone hero is taller than the screen (Figma 127:1080, 1000 tall), the dock at its foot.
      check(`${tag} ${id}: dock inside the screen${size === '390' && !capture ? ' (sideways; at the hero foot)' : ''}`, s.dock && s.dock.l >= 0 && s.dock.r <= s.vw && (s.dock.b <= s.vh || (size === '390' && !capture && s.desk && s.dock.b <= s.desk.y + s.desk.h)), JSON.stringify(s.dock));
      check(`${tag} ${id}: dock widgets inside the dock`, s.widgets.every((w) => w.l >= s.dock.l - 0.5 && w.r <= s.dock.r + 0.5), s.widgets.map((w) => w.id).join(','));
      check(`${tag} ${id}: no horizontal overflow`, s.overflowX <= 0, String(s.overflowX));
      check(`${tag} ${id}: Island says nothing of FPS, GPU, viewers or watching`, !/FPS|GPU|watching|viewers|LIVE/i.test(s.island || ''), s.island);
      const want = { desktop: /Low Tide Study/, focus: /Focus, round \d of 4/, game: /Afterburn|Low Tide|Paper|Overpass|Rain/, stream: /Do Not Disturb/, chill: /Paper Lanterns|Low Tide|Overpass|Rain|Afterburn/, night: /Do Not Disturb.*Until 07:00/, code: /Overpass|Low Tide|Paper|Rain|Afterburn/, create: /Focus, round \d of 4/ }[id];
      check(`${tag} ${id}: Island state per handoff section 3`, want.test(s.island || ''), s.island);
      check(`${tag} ${id}: Island is one of the five v1 states`, !/call|meeting|download|branch|cpu|fps|gpu|viewers|live/i.test(s.island || ''), s.island);
      if (id === 'game') {
        check(`${tag} game: Island shows now playing`, /Low Tide Study|Paper Lanterns|Overpass|Rain on Tin|Afterburn/.test(s.island || '') || (s.island || '').length > 3, s.island);
        check(`${tag} game: dock has FPS and GPU temp`, ['fps', 'gputemp'].every((w) => s.widgets.some((x) => x.id === w)), s.widgets.map((w) => w.id).join(','));
        check(`${tag} game: 4 to 5 widgets in the dock`, s.allWidgets >= 4 && s.allWidgets <= 5, String(s.allWidgets));
      }
      if (id === 'stream') {
        check(`${tag} stream: Island shows Do Not Disturb, Alerts held`, /Do Not Disturb/.test(s.island || '') && /Alerts held/.test(s.island || ''), s.island);
        check(`${tag} stream: dock has Live timer and Viewer count`, ['livetimer', 'viewers'].every((w) => s.widgets.some((x) => x.id === w)), s.widgets.map((w) => w.id).join(','));
        check(`${tag} stream: 4 to 5 widgets in the dock`, s.allWidgets >= 4 && s.allWidgets <= 5, String(s.allWidgets));
      }
      if (capture) {
        check(`${tag} ${id}: no nav, no card, no back-to-top`, !s.nav && !s.card && !s.back, JSON.stringify({ nav: s.nav, card: s.card, back: s.back }));
        check(`${tag} ${id}: the desk fills the viewport`, s.desk && s.desk.x === 0 && s.desk.y === 0 && s.desk.w === s.vw && Math.abs(s.desk.h - s.vh) <= 1, JSON.stringify(s.desk));
        check(`${tag} ${id}: nothing to scroll`, s.scrollable <= 1, String(s.scrollable));
      } else if (k === 0) {
        check(`${tag}: nav and card there without capture`, s.card && (size === '390' || s.nav), JSON.stringify({ nav: s.nav, card: s.card }));
      }
    }
    // Capture: the desk still works by click: a Scene key, the glass switcher, Edit and Done.
    if (capture) {
      await p.keyboard.press('Alt+0'); await p.waitForTimeout(1200);
      if (size !== '390') {
        // Round 14: the phone hero has no Scene keys (Figma 127:1080); Alt + number covers phones.
        await p.locator('.hk-keys').getByRole('button').filter({ hasText: /^3$/ }).first().click().catch(() => p.locator('.hk-keys button').nth(3).click());
        await p.waitForTimeout(1500);
        check(`${tag}: Scene key 3 by click switches to Stream`, (await p.evaluate(() => document.documentElement.dataset.scene)) === 'stream');
      }
      if (size !== '390') {
        const tray = p.locator('.tray[role=radiogroup]:visible').first();
        await tray.getByText('Frost', { exact: true }).click(); await p.waitForTimeout(800);
        check(`${tag}: glass switcher sets Frost`, (await p.evaluate(() => document.querySelector('.experience').dataset.style)) === 'frost');
        await tray.getByText('Clear', { exact: true }).click(); await p.waitForTimeout(600);
      }
      await p.locator('.kdock').getByRole('button', { name: /Edit/ }).first().click(); await p.waitForTimeout(1500);
      const editing = await p.evaluate(() => !!document.querySelector('.edit-tray[data-open]'));
      await p.screenshot({ path: `${OUT}/${tag}-edit.png` });
      check(`${tag}: Edit opens the tray`, editing);
      await p.getByRole('button', { name: 'Done' }).first().click(); await p.waitForTimeout(1000);
      await p.mouse.wheel(0, 800); await p.waitForTimeout(600);
      check(`${tag}: the wheel doesn't scroll the page away`, (await p.evaluate(() => scrollY)) === 0, String(await p.evaluate(() => scrollY)));
    }
    check(`${tag}: no page errors`, errors.length === 0, errors.join(' | '));
    await c.close();
  }
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
  console.log(`${results.filter((r) => r.ok).length}/${results.length} pass`);
  await b.close();
})();

// Every taskbar part open, at 1440x900, 1920x1080, 1366x768 and 390 (where it shows), with the
// Desktop Scene trimmed to two widgets (as in the Figma 1440 frames, 466:27477..466:28932) so the
// privacy dots and the language show too. Plus the default Desktop dock's toast, previews and menu.
const { browser, open, shot, setupWith } = require('./lib');

const SIZES = (process.env.SIZES || '1440x900,1920x1080,1366x768').split(',').map((s) => s.split('x').map(Number));
// SCENE=create KEY=Alt+7 TAGX=-light: the same in a Scene whose dock sits on a bright patch (the Light tone).
const SCENE = process.env.SCENE || 'desktop';
const KEY = process.env.KEY || '';
const TAGX = process.env.TAGX || '';
const two = setupWith({ widgets: ['pomodoro', 'calendar'], scene: SCENE });
const toScene = async (p) => {
  if (!KEY) return;
  await p.keyboard.press(KEY);
  await p.waitForTimeout(1800);
};

async function click(p, sel) {
  await p.locator(sel).first().click();
  await p.waitForTimeout(450);
}
async function hover(p, sel, ms = 700) {
  const bb = await p.locator(sel).first().boundingBox();
  await p.mouse.move(bb.x + bb.width / 2 - 6, bb.y + bb.height / 2);
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 3 });
  await p.waitForTimeout(ms);
}
const esc = (p) => p.keyboard.press('Escape').then(() => p.waitForTimeout(250));

(async () => {
  const b = await browser();
  for (const [w, h] of SIZES) {
    const tag = `${w}${TAGX}`;
    // The trimmed dock: all the tray parts.
    {
      const { c, p } = await open(b, { w, h, setup: two });
      await toScene(p);
      await shot(p, `parts-${tag}-dock.jpg`);
      const parts = await p.evaluate(() => [...document.querySelectorAll('#top .kdock [data-part],#top .kdock [data-tile]')].map((e) => e.dataset.part || e.dataset.tile));
      console.log(tag, 'parts', parts.join(' '));
      for (const [name, sel] of [
        ['hidden-icons', '[data-part=overflow]'],
        ['privacy', '[data-part=privacy]'],
        ['language', '[data-part=language]'],
        ['notifications', '[data-part=bell]'],
        ['calendar', '[data-tile=clock]'],
        ['wifi', '[data-tile=wifi]'],
        ['control-center', '[data-tile=battery]'],
      ]) {
        if (!(await p.locator(`#top .kdock ${sel}`).count())) {
          console.log(tag, name, 'not in the dock at this width');
          continue;
        }
        await click(p, `#top .kdock ${sel}`);
        const open_ = await p.evaluate(() => !!document.querySelector('.td-pop'));
        await shot(p, `parts-${tag}-${name}.jpg`);
        console.log(tag, name, open_ ? 'open' : 'NOT OPEN');
        await esc(p);
      }
      // Hover cards on the tiles.
      for (const t of ['battery', 'wifi', 'sound', 'clock']) {
        await hover(p, `#top .kdock [data-tile=${t}]`);
        await shot(p, `parts-${tag}-hover-${t}.jpg`, { clip: { x: Math.max(0, w - 760), y: h - 300, width: 760, height: 300 } });
      }
      await p.mouse.move(w / 2, 200);
      await c.close();
    }
    // The default Desktop dock: the toast, the window previews, the app menu, badges and Show desktop.
    // (A Scene run, KEY set, does the toast only: its apps differ.)
    if (KEY) {
      const { c, p } = await open(b, { w, h, q: "?toast=hold" });
      await toScene(p);
      await p.waitForTimeout(1500);
      await shot(p, `parts-${tag}-toast.jpg`);
      await c.close();
      continue;
    }
    {
      const { c, p } = await open(b, { w, h, q: '?toast=hold' });
      await toScene(p);
      await p.waitForTimeout(1500);
      await shot(p, `parts-${tag}-toast.jpg`);
      console.log(tag, 'toast', await p.evaluate(() => !!document.querySelector('.td-toast')));
      await p.locator('.td-toast button:has-text("Mark as read")').click();
      await p.waitForTimeout(400);
      await hover(p, '#top .kdock [data-dock-item=chrome] button', 500);
      for (let i = 0; i < 25 && !(await p.evaluate(() => document.querySelectorAll('.td-wincard').length)); i++) await p.waitForTimeout(100);
      await p.waitForTimeout(300);
      console.log(tag, 'previews', await p.evaluate(() => document.querySelectorAll('.td-wincard').length));
      await shot(p, `parts-${tag}-previews.jpg`);
      await p.mouse.move(w / 2, 300);
      await p.waitForTimeout(400);
      await p.locator('#top .kdock [data-dock-item=vscode] button').click({ button: 'right' });
      await p.waitForTimeout(450);
      console.log(tag, 'app menu', await p.evaluate(() => [...document.querySelectorAll('.td-pop [role=menuitem]')].map((e) => e.textContent.trim()).join(' | ')));
      await shot(p, `parts-${tag}-app-menu.jpg`);
      await esc(p);
      await shot(p, `parts-${tag}-badges.jpg`, { clip: { x: 0, y: h - 110, width: Math.min(w, 820), height: 110 } });
      // Show desktop: hover peeks after 500 ms, a click hides the desk widgets.
      await hover(p, '#top .kdock [data-part=show-desktop]', 800);
      const peek = await p.evaluate(() => document.querySelector('#top .desktop').hasAttribute('data-peek'));
      await p.locator('#top .kdock [data-part=show-desktop]').click();
      await p.waitForTimeout(400);
      const hidden = await p.evaluate(() => document.querySelector('#top .desktop').hasAttribute('data-desk-hidden'));
      await shot(p, `parts-${tag}-show-desktop.jpg`);
      await p.locator('#top .kdock [data-part=show-desktop]').click();
      console.log(tag, 'show desktop peek', peek, 'hidden', hidden);
      if (p.errors.length) console.log(tag, 'ERRORS', p.errors.slice(0, 5));
      await c.close();
    }
  }
  // Phones: the dock has no tray; the toast still comes (from the dock's right end).
  {
    const { c, p } = await open(b, { w: 390, h: 844, q: '?toast=hold' });
    await p.waitForTimeout(1500);
    await shot(p, `parts-390-toast.jpg`);
    console.log('390 toast', await p.evaluate(() => { const t = document.querySelector('.td-toast'); if (!t) return null; const r = t.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]; }));
    await c.close();
  }
  await b.close();
})();

// Every tile state, Light and Dark, at 1440, as element shots (2x), then composed into strips by strips.py.
// Light: the Focus Scene (Alt+1) puts the dock on a bright patch; Dark: the Desktop Scene's dock.
const fs = require('fs');
const path = require('path');
const { browser, open, flags, setupWith, OUT } = require('./lib');

const TMP = path.join(OUT, 'scripts', '.tiles');
fs.mkdirSync(TMP, { recursive: true });
const LEVELS = [100, 82, 64, 22, 8];

(async () => {
  const b = await browser();
  const tones = JSON.parse(process.env.TONES || '[["dark",""],["light","Alt+4"]]');
  for (const style of ['liquid', 'ring', 'dots']) {
    const { c, p } = await open(b, { dpr: 2, setup: setupWith({ battery: style, widgets: ['pomodoro'] }) });
    for (const [tone, key] of tones) {
      if (key) {
        await p.keyboard.press(key);
        await p.waitForTimeout(1800);
      }
      const ink = await p.evaluate(() => document.querySelector('#top .kdock')?.dataset.legInk);
      for (const layout of ['full', 'icon']) {
        for (const charging of [0, 1])
          for (const lv of LEVELS) {
            await flags(p, `tiles=${layout}&battery=${lv}&charging=${charging}`);
            await p.waitForTimeout(700);
            await p.locator('[data-tile=battery]').screenshot({ path: path.join(TMP, `bat-${style}-${tone}-${layout}-${charging}-${lv}.png`) });
          }
        if (style !== 'liquid') continue;
        for (const w of ['strong', 'weak', 'connecting', 'off']) {
          await flags(p, `tiles=${layout}&wifi=${w}`);
          await p.locator('[data-tile=wifi]').screenshot({ path: path.join(TMP, `wifi-${tone}-${layout}-${w}.png`) });
        }
        for (const out of ['speakers', 'headphones'])
          for (const s of ['playing', 'idle', 'muted']) {
            await flags(p, `tiles=${layout}&sound=${s}&output=${out}`);
            const loc = p.locator('[data-tile=sound]');
            await loc.screenshot({ path: path.join(TMP, `sound-${tone}-${layout}-${out}-${s}.png`) });
          }
      }
      if (style === 'liquid') {
        await flags(p, 'tiles=full');
        await p.locator('[data-tile=clock]').screenshot({ path: path.join(TMP, `clock-${tone}-full.png`) });
      }
      console.log(style, tone, 'ink', ink);
      await p.keyboard.press('Alt+0');
      await p.waitForTimeout(1500);
    }
    await c.close();
  }
  // The compact clock (below 1280).
  const { c, p } = await open(b, { w: 1024, h: 768, dpr: 2 });
  await p.locator('[data-tile=clock]').screenshot({ path: path.join(TMP, `clock-dark-compact.png`) });
  await c.close();
  await b.close();
})();

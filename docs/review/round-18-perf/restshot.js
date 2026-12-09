// The hero at rest, every Scene, before (3410) and after (3411): the dock strip and the whole hero, for a pixel diff.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const port of [3410, 3411]) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (x) => x.abort());
    await p.goto(`http://localhost:${port}/?nogl=1`, { waitUntil: 'load' });
    await p.waitForTimeout(3000);
    for (const k of [0, 2, 5]) {
      await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(2500);
      await p.addStyleTag({ content: '*{animation-play-state:paused!important;caret-color:transparent!important}' });
      await p.screenshot({ path: `/tmp/claude-0/r17/perf19/rest-${port}-${k}.png`, clip: { x: 0, y: 780, width: 1440, height: 120 } });
    }
    await c.close();
  }
  await b.close();
})();

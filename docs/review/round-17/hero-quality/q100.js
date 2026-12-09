// The hero wallpaper at 100%: Desktop and Night, 1440x900 at 1x and 2x, old (3410) vs new (3411). UI hidden.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const d of [1, 2]) for (const [scene, key] of [['desktop', 0], ['night', 5], ['code', 6]]) for (const port of [3410, 3411]) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: d });
    const p = await c.newPage();
    await p.route('**/api.open-meteo.com/**', (r) => r.abort());
    await p.goto(`http://localhost:${port}/?nogl=1`, { waitUntil: 'load' });
    await p.waitForTimeout(2500);
    if (key) { await p.keyboard.press(`Alt+${key}`); await p.waitForTimeout(3000); }
    // Only the wallpaper: every layer above it hidden.
    await p.addStyleTag({ content: '.desktop > :not(:first-child), header, nav, .kdock, .hk-keys, .isl, .hero-col, .hi-card, .tray, [class*="widget"] { visibility: hidden !important; }' });
    await p.waitForTimeout(600);
    await p.screenshot({ path: `/tmp/claude-0/r17/q/page-${scene}-${d}x-${port === 3410 ? 'old' : 'new'}.png` });
    await c.close();
  }
  await b.close();
})();

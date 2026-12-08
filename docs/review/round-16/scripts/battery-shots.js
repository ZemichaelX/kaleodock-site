// Round 16: the tray's battery tile, collapsed (icon) and with room (full, ?tiles=full),
// at 82%, 22% (low), 8% (critical) and charging, over a light and a dark wallpaper.
// Usage: node battery-shots.js [port]  -> docs/review/round-16/legibility/battery-*.png
const { chromium } = require('playwright');
const path = require('path');
const PORT = process.argv[2] || 3397;
const OUT = path.resolve(__dirname, '../legibility');
const WALLS = [['glass/03', 'light'], ['abstract/04', 'dark']];
const STATES = [['82', ''], ['22', ''], ['8', ''], ['64', '&charging=1']];
(async () => {
  const b = await chromium.launch();
  for (const [pick, tone] of WALLS)
    for (const layout of ['icon', 'full']) {
      const shots = [];
      for (const [level, extra] of STATES) {
        const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
        await c.addInitScript((p) => localStorage.setItem('kaleo:wallpaper-picks:v1', JSON.stringify({ desktop: p })), pick);
        const p = await c.newPage();
        await p.route('**/api.open-meteo.com/**', (r) => r.abort());
        await p.goto(`http://localhost:${PORT}/?nogl=1&battery=${level}${extra}${layout === 'full' ? '&tiles=full' : ''}`, { waitUntil: 'load' });
        await p.waitForTimeout(3000);
        await p.mouse.move(2, 450);
        await p.waitForTimeout(800);
        const tray = await p.locator('#top .kdock [data-g="tray"]').boundingBox();
        const file = `${OUT}/battery-${tone}-${layout}-${level}${extra ? '-charging' : ''}.png`;
        await p.screenshot({ path: file, clip: { x: tray.x - 8, y: tray.y - 12, width: Math.min(560, tray.width + 16), height: tray.height + 24 } });
        shots.push(file);
        await c.close();
      }
      process.stderr.write(`${tone} ${layout}: ${shots.length}\n`);
    }
  await b.close();
})();

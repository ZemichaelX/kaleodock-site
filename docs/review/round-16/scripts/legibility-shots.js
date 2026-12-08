// Round 16: before/after screenshots of the dock and the Scene keys over a warm light, a
// dark and a mixed wallpaper picked on Desktop (1440x900, CSS glass, reduced motion).
// Usage: node legibility-shots.js <port> <tag>   (tag: before | after)
// Writes docs/review/round-16/legibility/<wallpaper>-<style>-<tag>-{full,dock,keys}.png
// (the full screens were then saved as JPEG, quality 82, to keep the repo small).
const { chromium } = require('playwright');
const path = require('path');
const PORT = process.argv[2] || 3397;
const TAG = process.argv[3] || 'after';
const OUT = path.resolve(__dirname, '../legibility');
const CASES = [
  ['abstract/03', 'paper-suns', 'warm light'],
  ['abstract/02', 'terracotta-flow', 'warm light'],
  ['abstract/04', 'copper-flow', 'dark'],
  ['cities/01', 'dusk-skyline', 'dark, busy'],
  ['abstract/01', 'silk', 'mixed'],
  ['classics/01', 'glass-petals', 'mixed'],
];
const STYLES = (process.env.STYLES || 'Clear').split(',');
(async () => {
  const b = await chromium.launch();
  for (const [pick, slug] of CASES)
    for (const style of STYLES) {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      await c.addInitScript((p) => localStorage.setItem('kaleo:wallpaper-picks:v1', JSON.stringify({ desktop: p })), pick);
      const p = await c.newPage();
      await p.route('**/api.open-meteo.com/**', (r) => r.abort());
      await p.goto(`http://localhost:${PORT}/?nogl=1`, { waitUntil: 'load' });
      await p.waitForTimeout(3000);
      if (style !== 'Clear') {
        await p.click(`#top .tray button:has-text("${style}")`);
        await p.waitForTimeout(800);
      }
      await p.mouse.move(2, 450);
      await p.waitForTimeout(1500);
      const name = `${slug}-${style.toLowerCase()}-${TAG}`;
      await p.screenshot({ path: `${OUT}/${name}-full.png` });
      const dock = await p.locator('#top .kdock').boundingBox();
      const keys = await p.locator('#top .hk-keys').boundingBox();
      if (dock) await p.screenshot({ path: `${OUT}/${name}-dock.png`, clip: { x: Math.max(0, dock.x - 8), y: dock.y - 8, width: Math.min(1440, dock.width + 16), height: dock.height + 16 } });
      if (keys) await p.screenshot({ path: `${OUT}/${name}-keys.png`, clip: { x: keys.x - 8, y: keys.y - 8, width: keys.width + 16, height: keys.height + 16 } });
      process.stderr.write(`${name}\n`);
      await c.close();
    }
  await b.close();
})();

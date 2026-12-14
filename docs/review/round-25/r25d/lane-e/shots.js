// Round 25d lane E: screenshots for every item, at 1366, 1536, 1920 and 390.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:3425';
const OUT = __dirname + '/../pages';
const SIZES = [[1366, 768], [1536, 816], [1920, 1080], [390, 844]];
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
async function el(p, sel, path, pad = 16) {
  const e = p.locator(sel).first();
  if (!(await e.count())) return console.log('missing', sel);
  await e.scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
  const b = await e.boundingBox();
  const vw = p.viewportSize().width;
  await p.screenshot({ path, clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: Math.min(vw - Math.max(0, b.x - pad), b.width + pad * 2), height: b.height + pad * 2 } });
}
(async () => {
  const b = await chromium.launch({ args: ARGS });
  for (const [w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w === 390 ? 2 : 1 });
    // Home: pricing card, Every screen card, the Control Center panel, Seven moods row.
    await p.goto(BASE + '/?glassdebug&glassguard=off', { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    const battery = p.locator('.hero-track button[aria-label^="Battery"], button[aria-label^="Battery"]').first();
    if (await battery.count()) { await battery.click().catch(() => {}); await p.waitForTimeout(700); await el(p, '#fly-cc, [id="fly-cc"]', `${OUT}/cc-panel-${w}.png`); await p.keyboard.press('Escape'); }
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += h) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(50); }
    await el(p, '.lw-price-card', `${OUT}/pricing-card-${w}.png`);
    await el(p, '.mtt-card:last-child', `${OUT}/every-screen-${w}.png`);
    await el(p, '.md-cards-row', `${OUT}/moods-row-${w}.png`);
    // Closing band in view: no back to top.
    await p.evaluate(() => document.querySelector('.cband-wrap').scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/btt-closing-band-${w}.png` });
    await p.evaluate(() => window.scrollTo(0, document.querySelector('#everyday').offsetTop + 300));
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/btt-midpage-${w}.png` });
    // Docs, the new guide, the changelog.
    await p.goto(BASE + '/docs', { waitUntil: 'networkidle' });
    await p.screenshot({ path: `${OUT}/docs-${w}.png`, fullPage: true });
    await p.goto(BASE + '/docs/hide-the-dock', { waitUntil: 'networkidle' });
    await p.screenshot({ path: `${OUT}/guide-hide-the-dock-${w}.png`, fullPage: true });
    await p.goto(BASE + '/changelog', { waitUntil: 'networkidle' });
    await p.screenshot({ path: `${OUT}/changelog-${w}.png` });
    // /wallpapers: the Island's album art, at 2x.
    const q = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await q.goto(BASE + '/wallpapers?glassdebug&glassguard=off', { waitUntil: 'networkidle' });
    await q.waitForTimeout(800);
    if (w > 390) await el(q, '.wph-island', `${OUT}/wallpapers-island-${w}.png`, 8);
    await el(q, '.kdock, [class*="dock"] [class*="music"], .wph-dock', `${OUT}/wallpapers-dock-${w}.png`, 4);
    await q.screenshot({ path: `${OUT}/wallpapers-${w}.png` });
    await q.close();
    await p.close();
  }
  await b.close();
})();

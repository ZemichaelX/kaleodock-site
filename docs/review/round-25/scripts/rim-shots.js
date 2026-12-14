// Round 25: the glass rim close up (Figma 389:20361): the hero dock and nav on a light and
// a dark Scene, and the hero's style tray, at deviceScaleFactor 2.
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3411";
const OUT = process.argv[3] || "docs/review/round-25/rim";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await p.goto(BASE + "/?nogl=1", { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  for (const [key, name] of [["0", "desktop-light"], ["5", "night-dark"]]) {
    if (key !== "0") { await p.keyboard.press(`Alt+${key}`); await p.waitForTimeout(1500); }
    const dock = await p.locator("#top .kdock").first().boundingBox();
    await p.screenshot({ path: `${OUT}/dock-${name}.png`, clip: { x: dock.x - 8, y: dock.y - 8, width: 420, height: dock.height + 16 } });
    const nav = await p.locator(".topnav").boundingBox();
    await p.screenshot({ path: `${OUT}/nav-${name}.png`, clip: { x: nav.x - 6, y: nav.y - 6, width: 360, height: nav.height + 12 } });
    const rim = await p.evaluate(() => { const s = getComputedStyle(document.querySelector("#top .kdock-glass"), "::after"); return s.backgroundImage.slice(0, 160); });
    console.log(name, rim);
  }
  await b.close();
})();

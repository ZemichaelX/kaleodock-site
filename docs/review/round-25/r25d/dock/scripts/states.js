// Round 25d (C): measurements on every dock: tile anatomy (heights, padding, glyph sizes),
// tray glyph backings at rest, hover and open states, numerals (Display/Dock, tabular),
// tile tone versus the dock's own tone, no badges or progress on app icons.
// Usage: PORT=3423 SIZE=1920x1080 THEME=light OUT=dir node states.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1920x1080").split("x").map(Number);
  const out = process.env.OUT || "/tmp";
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: process.env.THEME || "light" });
  const p = await ctx.newPage();
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3423}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(3000);
  const report = await p.evaluate(() => {
    const r = { bare: [], numerals: [], tone: [], marks: 0, tiles: [] };
    const docks = [...document.querySelectorAll(".kdock")];
    for (const d of docks) {
      const dockTone = d.closest("[data-tone]")?.getAttribute("data-tone");
      d.querySelectorAll(".td-tile.is-bare").forEach((t) => {
        const cs = getComputedStyle(t);
        const after = getComputedStyle(t, "::after");
        r.bare.push([t.getAttribute("data-tile") || t.getAttribute("data-part"), cs.backgroundColor, cs.boxShadow === "none" ? "no-shadow" : cs.boxShadow.slice(0, 30), after.opacity]);
      });
      d.querySelectorAll(".t-dock").forEach((n) => {
        const cs = getComputedStyle(n);
        r.numerals.push(`${cs.fontFamily.split(",")[0]} ${cs.fontWeight} ${cs.fontSize}/${cs.lineHeight} ${cs.fontVariantNumeric}`);
      });
      d.querySelectorAll(".td-tile, .dock-chip").forEach((t) => {
        const own = t.closest("[data-tone]");
        const tone = own?.getAttribute("data-tone");
        // A tile's tone must be its dock's (or, on a hero dock split by the wallpaper, its part's glass).
        const part = t.closest("[data-leg-part]");
        const want = part ? part.getAttribute("data-tone") : dockTone;
        if (tone !== want) r.tone.push([t.className.slice(0, 40), tone, want]);
      });
      r.marks += d.querySelectorAll(".td-progress, [class*='td-badge']:not(.td-bell *)").length;
    }
    const tile = document.querySelector('#top .kdock [data-tile="clock"]');
    if (tile) {
      const cs = getComputedStyle(tile);
      r.tiles.push(["clock", tile.getBoundingClientRect().width, cs.height, cs.paddingLeft, cs.paddingTop, cs.alignItems]);
    }
    document.querySelectorAll("#top .kdock .dock-chip").forEach((c) => {
      const root = c.firstElementChild?.firstElementChild;
      if (!root) return;
      const cs = getComputedStyle(root);
      const svg = root.querySelector("svg, img");
      r.tiles.push(["chip", c.getBoundingClientRect().height, cs.paddingLeft, cs.columnGap, svg ? `${svg.getBoundingClientRect().width}x${svg.getBoundingClientRect().height}` : "-"]);
    });
    document.querySelectorAll("#top .kdock .td-tile.is-bare svg").forEach((g) => r.tiles.push(["glyph", g.getBoundingClientRect().width]));
    return r;
  });
  console.log(JSON.stringify(report, null, 1));
  // Hover the bell, open the overflow: screenshots of the tray.
  const tray = p.locator('#top .kdock [data-g="tray"]');
  await p.locator('#top .kdock [data-part="bell"]').hover();
  await p.waitForTimeout(400);
  await tray.screenshot({ path: `${out}/states-hover-bell-${w}.png` });
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('#top .kdock [data-part="bell"]'), "::after").backgroundColor);
  console.log("bell hover backing", bg);
  await p.locator('#top .kdock [data-part="overflow"]').click();
  await p.waitForTimeout(500);
  await tray.screenshot({ path: `${out}/states-open-overflow-${w}.png` });
  const ov = await p.evaluate(() => {
    const t = document.querySelector('#top .kdock [data-part="overflow"]');
    return [getComputedStyle(t, "::after").backgroundColor, getComputedStyle(t).color];
  });
  console.log("overflow open backing, ink", ov);
  await p.keyboard.press("Escape");
  await p.mouse.move(5, 5);
  await p.waitForTimeout(300);
  await p.locator('#top .kdock [data-part="show-desktop"]').hover();
  await p.waitForTimeout(400);
  await tray.screenshot({ path: `${out}/states-hover-showdesk-${w}.png` });
  await b.close();
})();

// Round 25 (tone): full-page screenshots of every page, for a before/after comparison.
// node docs/review/round-25/tone/scripts/shots.js <base> <outdir>
// 1440x900 and 390x844, light scheme; home and /wallpapers in the dark scheme too. Every
// deferred section is mounted first (a pass down the page), then the page is shot from the top.
const fs = require("fs");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3415";
const OUT = process.argv[3] || "/tmp/shots";
const PAGES = ["/", "/wallpapers", "/widgets", "/docs", "/docs/install", "/changelog", "/roadmap", "/terms", "/privacy", "/refund", "/thanks"];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ])
    for (const scheme of ["light", "dark"])
      for (const path of PAGES) {
        if (scheme === "dark" && !["/", "/wallpapers"].includes(path)) continue;
        const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, reducedMotion: "reduce" });
        const p = await ctx.newPage();
        await p.route("**/api.open-meteo.com/**", (x) => x.abort());
        await p.goto(`${BASE}${path}${path === "/" ? "?nogl=1" : ""}`, { waitUntil: "networkidle" });
        const H = await p.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < H; y += 600) await p.evaluate((y) => window.scrollTo(0, y), y);
        await p.waitForTimeout(900);
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForTimeout(700);
        const name = `${path === "/" ? "home" : path.slice(1).replace(/\//g, "-")}-${w}-${scheme}.png`;
        await p.screenshot({ path: `${OUT}/${name}`, fullPage: true, animations: "disabled" });
        await ctx.close();
      }
  await b.close();
})();

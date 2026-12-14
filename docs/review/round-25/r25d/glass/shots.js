// Round 25c lane A: the hero (with the Scenes hint) and the Scenes section in each glass style,
// light and dark, at 1536x816 and 390x844. Usage: node shots.js <port> [outdir]
const { chromium } = require("playwright");
const path = require("path");
const PORT = process.argv[2] || 3421;
const OUT = process.argv[3] || __dirname;
const STYLES = [["Clear", "clear"], ["Prism", "prism"], ["Frost", "frost"], ["Solid dark", "solid"]];
(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [w, h] of (process.env.ONLY390 ? [[390, 844]] : [[1536, 816], [390, 844]])) {
    for (const theme of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`http://localhost:${PORT}/?glassdebug&glassguard=off`, { waitUntil: "load" });
      await page.mouse.move(5, 5);
      await page.waitForTimeout(4500); // WebGL gate and the Scenes hint (3 s)
      for (const [s, id] of STYLES) {
        await page.evaluate(() => {
          document.documentElement.style.scrollBehavior = "auto";
          window.scrollTo(0, 0);
        });
        await page.evaluate((t) => document.querySelector(`#top [role=radio][title="${t}"]`).click(), s);
        await page.mouse.move(5, 5);
        await page.waitForTimeout(900);
        const gl = await page.evaluate(() => document.documentElement.dataset.glass);
        await page.screenshot({ path: path.join(OUT, `hero-${id}-${theme}-${w}.png`) });
        // Instant scroll (the page scrolls smoothly), then wait for the section's desks to settle.
        await page.evaluate(() => {
          document.documentElement.style.scrollBehavior = "auto";
          window.scrollTo(0, document.getElementById("scenes").getBoundingClientRect().top + window.scrollY);
        });
        await page.waitForTimeout(1500);
        await page.screenshot({ path: path.join(OUT, `scenes-${id}-${theme}-${w}.png`) });
        console.log(w, theme, s, "glass:", gl);
      }
      await ctx.close();
    }
  }
  await browser.close();
})();

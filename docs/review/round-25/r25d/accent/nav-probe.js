// Round 25c lane B: the nav's tone over each page's sections, at four sizes.
// For each route and scroll step: the nav's data-tone, its painted fill, the band under its
// middle (by elementsFromPoint, test-side only) and whether they agree. Screenshots of the nav.
// Usage: BASE=http://localhost:3422 node nav-probe.js [route ...]
const { chromium } = require("playwright");
const path = require("path");
const BASE = process.env.BASE || "http://localhost:3422";
const OUT = path.join(__dirname, "nav");
const SIZES = (process.env.SIZES || "1366x768,1536x816,1920x1080,390x844").split(",").map((s) => s.split("x").map(Number));
const ROUTES = process.argv.slice(2).length ? process.argv.slice(2) : ["/", "/widgets", "/wallpapers", "/docs", "/changelog", "/roadmap", "/terms"];
const SHOTS = process.env.SHOTS !== "0";

(async () => {
  require("fs").mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  let bad = 0;
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const route of ROUTES) {
      await page.goto(`${BASE}${route}${route.includes("?") ? "&" : "?"}glassdebug&glassguard=off`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const y = Math.round(((total - h) * i) / steps);
        // Scroll in a few hops so the IntersectionObservers see the way down.
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
        await page.waitForTimeout(350);
        const r = await page.evaluate(() => {
          const nav = document.querySelector(".topnav");
          const b = nav.getBoundingClientRect();
          const x = b.left + 6;
          const my = b.top + b.height / 2;
          // What is under the nav's middle: the innermost band there (sections, headers, footers, data-band).
          const under = document.elementsFromPoint(x + 200, my).filter((e) => !e.closest(".topnav-wrap"));
          const band = under.find((e) => e.matches("[data-band], section[data-tone], header[data-tone], footer[data-tone]"));
          const want = band ? band.getAttribute("data-band") === "measured" ? "measured" : band.getAttribute("data-band") || band.dataset.tone : document.querySelector(".experience").dataset.tone;
          const cs = getComputedStyle(nav);
          return {
            tone: nav.dataset.tone,
            mix: nav.hasAttribute("data-tone-mix"),
            clear: nav.hasAttribute("data-clear"),
            bg: cs.backgroundImage !== "none" ? cs.backgroundImage.slice(0, 80) : cs.backgroundColor,
            band: band ? `${band.tagName.toLowerCase()}${band.id ? "#" + band.id : ""}.${[...band.classList].slice(0, 2).join(".")}` : "(page)",
            want,
          };
        });
        const ok = r.want === "measured" || r.want === r.tone;
        if (!ok) bad++;
        console.log(`${w}x${h} ${route} y=${y} nav=${r.tone}${r.mix ? "+mix" : ""}${r.clear ? " clear" : ""} under=${r.band}(${r.want}) ${ok ? "ok" : "MISMATCH"} fill=${r.bg}`);
        if (SHOTS && (i % 3 === 0 || !ok)) {
          const name = `${route.replace(/\W+/g, "_") || "home"}-${w}-${i}${ok ? "" : "-MISMATCH"}.png`;
          await page.screenshot({ path: path.join(OUT, name), clip: { x: 0, y: 0, width: w, height: Math.min(h, 120) } });
        }
      }
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`mismatches: ${bad}`);
})();

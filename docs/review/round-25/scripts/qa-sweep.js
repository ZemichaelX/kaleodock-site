// Round 25 QA sweep: every page at the four sizes the owner checks.
// node docs/review/round-25/scripts/qa-sweep.js [base] [outDir]
// For each page and size: no sideways scroll, no visible text or control cut by the
// viewport's right edge, the nav's links not overlapping, and a screenshot of the
// first screen. Writes report.json next to the screenshots.
const { chromium } = require("playwright");
const fs = require("fs");
const BASE = process.argv[2] || "http://localhost:3411";
const OUT = process.argv[3] || "docs/review/round-25/qa";
fs.mkdirSync(OUT, { recursive: true });
const PAGES = ["/", "/widgets", "/wallpapers", "/docs", "/docs/install", "/docs/keyboard-shortcuts", "/changelog", "/roadmap", "/thanks", "/privacy"];
const SIZES = [
  [1440, 900],
  [1536, 816],
  [1920, 1080],
  [390, 844],
];

(async () => {
  const b = await chromium.launch();
  const rows = [];
  for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    for (const path of PAGES) {
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const sideways = document.documentElement.scrollWidth > vw + 1;
        // Leaf text and controls that are visible and run past the right edge, outside any scroller.
        const cut = [];
        for (const el of document.querySelectorAll("a, button, p, h1, h2, h3, li, span, input, label")) {
          const q = el.getBoundingClientRect();
          if (q.width === 0 || q.height === 0 || q.right <= vw + 1 || q.left >= vw) continue;
          const s = getComputedStyle(el);
          if (s.visibility === "hidden" || +s.opacity === 0) continue;
          let scroller = false;
          for (let a = el.parentElement; a; a = a.parentElement) {
            const o = getComputedStyle(a);
            if (/(auto|scroll|hidden|clip)/.test(o.overflowX) && a.getBoundingClientRect().right <= vw + 1) { scroller = true; break; }
          }
          if (!scroller && el.closest("[aria-hidden=true]") === null) cut.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)} "${(el.textContent || "").trim().slice(0, 24)}"`);
        }
        // Nav links overlapping each other.
        const links = [...document.querySelectorAll(".topnav a, .topnav button")].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden");
        let overlap = 0;
        for (let i = 0; i < links.length; i++)
          for (let j = i + 1; j < links.length; j++) {
            const a = links[i].getBoundingClientRect(), c = links[j].getBoundingClientRect();
            if (links[i].contains(links[j]) || links[j].contains(links[i])) continue;
            if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) overlap++;
          }
        const docsLink = [...document.querySelectorAll(".topnav a")].some((a) => a.getAttribute("href") === "/docs" && a.getBoundingClientRect().width > 0);
        const footer = document.querySelector("footer");
        const socials = footer ? footer.querySelectorAll('a[href*="x.com"], a[href*="instagram"], a[href*="threads"], a[href*="tiktok"], a[href*="youtube"]').length : 0;
        const help = footer ? ["/docs", "/changelog", "/roadmap"].every((hr) => footer.querySelector(`a[href="${hr}"]`)) : false;
        return { sideways, cut: cut.slice(0, 5), navOverlap: overlap, docsInNav: docsLink, socials, helpColumn: help };
      });
      const name = `${(path === "/" ? "home" : path.slice(1).replace(/\//g, "-"))}-${w}x${h}.png`;
      await p.screenshot({ path: `${OUT}/${name}` });
      rows.push({ page: path, size: `${w}x${h}`, ...r });
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(rows, null, 1));
  for (const r of rows) console.log(`${r.size.padEnd(10)} ${r.page.padEnd(26)} sideways=${r.sideways} cut=${r.cut.length} navOverlap=${r.navOverlap} docsInNav=${r.docsInNav} socials=${r.socials} help=${r.helpColumn}${r.cut.length ? "  " + r.cut.join(" | ") : ""}`);
})();

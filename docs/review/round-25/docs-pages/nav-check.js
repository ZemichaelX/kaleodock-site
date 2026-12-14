/* eslint-disable @typescript-eslint/no-require-imports -- a plain Node script */
// Round 25: the top nav with Docs, before and after launch (?checkout=1, previews only), at each
// desktop width. Reports the gaps between the logo, the links and the button (negative = overlap)
// and any link that wraps. Saves a crop of the nav per width.
// node nav-check.js <outDir> [base] [page]
const { chromium } = require("playwright");

const out = process.argv[2] || ".";
const base = process.argv[3] || "http://localhost:3413";
const path = process.argv[4] || "/docs";
const widths = (process.argv[5] || "360,390,768,1024,1280,1440,1536,1920").split(",").map(Number);

(async () => {
  const browser = await chromium.launch();
  for (const launched of [false, true]) {
    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`${base}${path}${launched ? "?checkout=1" : ""}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const nav = document.querySelector("nav.topnav");
        const kids = [...nav.children].filter((e) => e.offsetParent !== null || e.getClientRects().length);
        const logo = nav.querySelector("a[aria-label='Kaleo Dock home']").getBoundingClientRect();
        const div = nav.querySelector(":scope > div");
        const links = div && getComputedStyle(div).display !== "none" ? div : null;
        const lb = links ? links.getBoundingClientRect() : null;
        const linkEls = links ? [...links.querySelectorAll("a")] : [];
        const wrapped = linkEls.filter((a) => a.getBoundingClientRect().height > 41).map((a) => a.textContent);
        const right = kids[kids.length - 2] ?? null;
        const btn = nav.querySelector(".btn-primary");
        const rb = (btn ?? right)?.getBoundingClientRect();
        const rightGroup = btn?.parentElement?.tagName === "SPAN" ? btn.parentElement.getBoundingClientRect() : rb;
        return {
          links: linkEls.map((a) => a.textContent).join(" "),
          logoToLinks: lb ? Math.round(lb.left - logo.right) : null,
          linksToRight: lb && rightGroup ? Math.round(rightGroup.left - lb.right) : null,
          wrapped,
          navH: Math.round(nav.getBoundingClientRect().height),
          // Content wider than the bar: something is pushed out (the menu button on phones).
          overflow: nav.scrollWidth - nav.clientWidth,
          menuInside: (() => {
            const m = nav.querySelector(".topnav-menu");
            if (!m || !m.getClientRects().length) return null;
            return m.getBoundingClientRect().right <= nav.getBoundingClientRect().right;
          })(),
        };
      });
      console.log(launched ? "after " : "before", w, JSON.stringify(r));
      await page.screenshot({ path: `${out}/nav-${launched ? "after" : "before"}-${w}.png`, clip: { x: 0, y: 0, width: w, height: 92 } });
      await ctx.close();
    }
  }
  await browser.close();
})();

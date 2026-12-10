/* eslint-disable @typescript-eslint/no-require-imports -- a plain Node script */
// Round 25: screenshots of the Docs, Changelog and Roadmap pages, with a check for sideways scroll.
// node shoot.js <outDir> [base] [pages,comma] [sizes like 1440x900,390x844] [schemes light,dark] [query]
const { chromium } = require("playwright");

const out = process.argv[2] || ".";
const base = process.argv[3] || "http://localhost:3413";
const pages = (process.argv[4] || "/docs,/docs/install,/changelog,/roadmap").split(",");
const sizes = (process.argv[5] || "1440x900,1280x800,1536x816,1920x1080,390x844").split(",");
const schemes = (process.argv[6] || "light").split(",");
const query = process.argv[7] || "";

(async () => {
  const browser = await chromium.launch();
  for (const scheme of schemes) {
    for (const s of sizes) {
      const [w, h] = s.split("x").map(Number);
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: scheme });
      const page = await ctx.newPage();
      for (const p of pages) {
        await page.goto(base + p + query, { waitUntil: "networkidle" });
        await page.waitForTimeout(400);
        const name = `${p.replace(/[/#?=]/g, "_") || "_home"}-${s}-${scheme}.png`;
        const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (ov > 0) console.log("OVERFLOW", p, s, ov);
        await page.screenshot({ path: `${out}/${name}`, fullPage: true });
        console.log("shot", name);
      }
      await ctx.close();
    }
  }
  await browser.close();
})();

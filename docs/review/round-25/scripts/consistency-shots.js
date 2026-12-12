// Round 25 item 3: screenshots of the consistency fixes.
// node docs/review/round-25/scripts/consistency-shots.js [base] [outDir]
// /wallpapers and /thanks tops at four sizes (the shared dock), the widgets teaser
// headline, the hero dock's Wallpaper tile (focal crop) close up, and widgets with
// segmented tabs on /widgets (Calm emphasis).
const { chromium } = require("playwright");
const fs = require("fs");
const BASE = process.argv[2] || "http://localhost:3411";
const OUT = process.argv[3] || "docs/review/round-25/consistency";
fs.mkdirSync(OUT, { recursive: true });
const SIZES = [
  [1440, 900],
  [1536, 816],
  [1920, 1080],
  [390, 844],
];

(async () => {
  const b = await chromium.launch();
  const report = [];
  for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    for (const path of ["/wallpapers", "/thanks"]) {
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      await p.waitForTimeout(600);
      const name = `${path.slice(1)}-${w}x${h}.png`;
      await p.screenshot({ path: `${OUT}/${name}` });
      // The dock: one band shown, inside the viewport, nothing clipped.
      const r = await p.evaluate(() => {
        const bands = [...document.querySelectorAll(".dock-band")];
        const shown = bands.filter((el) => el.firstElementChild && el.firstElementChild.getBoundingClientRect().width > 0);
        const bar = shown[0]?.querySelector(".kdock");
        const rb = bar?.getBoundingClientRect();
        const items = bar ? [...bar.querySelectorAll(".dock-item, .edit-btn, .dock-chip, [data-g] > span")] : [];
        const clipped = items.filter((el) => {
          const q = el.getBoundingClientRect();
          return q.width > 0 && (q.left < rb.left - 0.5 || q.right > rb.right + 0.5);
        }).length;
        const tile = bar?.querySelector(".wpk-btn-thumb");
        return {
          bands: bands.length,
          shown: shown.length,
          bar: rb ? [Math.round(rb.left), Math.round(rb.top), Math.round(rb.width), Math.round(rb.height)] : null,
          inView: rb ? rb.left >= 0 && rb.right <= innerWidth && rb.bottom <= document.documentElement.scrollHeight : false,
          clipped,
          tile: tile ? getComputedStyle(tile).backgroundPosition + " / " + getComputedStyle(tile).backgroundSize : null,
        };
      });
      report.push({ path, size: `${w}x${h}`, ...r });
    }
    if (w === 1440) {
      await p.goto(BASE + "/", { waitUntil: "networkidle" });
      const head = await p.evaluate(() => document.querySelector("#widgets h2")?.textContent);
      report.push({ path: "/ #widgets headline", text: head });
      const tile = p.locator("#top .wpk-btn").first();
      await tile.screenshot({ path: `${OUT}/hero-wallpaper-tile.png` });
      await p.goto(BASE + "/widgets", { waitUntil: "networkidle" });
      // The catalogue mounts its cards as they near the viewport: scroll until one with tabs is in.
      for (let i = 0; i < 40 && !(await p.locator(".wf-seg").count()); i++) {
        await p.mouse.wheel(0, 1200);
        await p.waitForTimeout(150);
      }
      const seg = p.locator(".wf-seg").first();
      await seg.scrollIntoViewIfNeeded();
      await p.waitForTimeout(400);
      const card = seg.locator("xpath=ancestor::*[contains(@class,'wf-card') or contains(@class,'wf-frame')][1]");
      await (await card.count() ? card : seg).screenshot({ path: `${OUT}/widget-calm-tabs.png` });
      report.push({ path: "/widgets .wf-seg on", style: await p.evaluate(() => { const e = document.querySelector(".wf-seg-item[data-on]"); const s = e && getComputedStyle(e); return s && `${s.backgroundColor} | ${s.boxShadow} | ${s.color}`; }) });
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 1));
})();

// Round 25: everything the hero dock opens sits POPOVER_GAP (12px) above the dock's glass.
// node docs/review/round-25/scripts/popover-gap.js [base]
// Opens each panel from the dock at 1440x900 and 1536x816 and measures
// (top of the dock's glass) - (bottom of the panel).
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3411";

const PANELS = [
  { name: "Control Center", open: '#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]', panel: '[role="dialog"][aria-label="Control Center"], [role="dialog"][aria-label="Tray"]' },
  { name: "Calendar", open: '#top button[aria-label*="alendar"]', panel: '[role="dialog"][aria-label="Calendar"]' },
  { name: "Notifications", open: '#top button[aria-label*="otification"]', panel: '[aria-label*="otification"][role="dialog"], [role="dialog"][aria-label="Notifications"]' },
  { name: "Wallpaper picker", open: "#top .wpk-btn", panel: ".wpk-panel" },
];

(async () => {
  const b = await chromium.launch();
  const rows = [];
  for (const [w, h] of [[1440, 900], [1536, 816], [1920, 1080]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(BASE + "/?nogl=1", { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    for (const x of PANELS) {
      const btn = p.locator(x.open).first();
      if (!(await btn.count())) {
        rows.push({ size: `${w}x${h}`, panel: x.name, gap: "no button" });
        continue;
      }
      await btn.click();
      await p.waitForTimeout(700);
      const gap = await p.evaluate((sel) => {
        const panel = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().height > 0);
        const glass = document.querySelector("#top .kdock .kdock-glass") || document.querySelector("#top .kdock");
        if (!panel || !glass) return null;
        return Math.round((glass.getBoundingClientRect().top - panel.getBoundingClientRect().bottom) * 10) / 10;
      }, x.panel);
      rows.push({ size: `${w}x${h}`, panel: x.name, gap });
      await p.keyboard.press("Escape");
      await p.waitForTimeout(400);
    }
    await ctx.close();
  }
  await b.close();
  console.table(rows);
})();

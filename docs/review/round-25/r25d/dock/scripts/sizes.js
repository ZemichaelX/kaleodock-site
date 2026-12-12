// Round 25d (C): the hero dock at S, M and L (bar heights 48, 62, 76), and with Edit open.
// Usage: PORT=3423 SIZE=1536x816 OUT=dir node sizes.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1536x816").split("x").map(Number);
  const out = process.env.OUT || "/tmp";
  const b = await chromium.launch();
  for (const size of ["S", "M", "L"]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript((s) => localStorage.setItem("kaleo-dock-setup-v1", JSON.stringify({ layouts: {}, edge: "bottom", size: s, shape: "full", battery: "liquid" })), size);
    const p = await ctx.newPage();
    await p.route("**/api.open-meteo.com/**", (x) => x.abort());
    await p.goto(`http://localhost:${process.env.PORT || 3423}/?nogl=1`, { waitUntil: "load" });
    await p.waitForTimeout(2500);
    const d = p.locator("#top .kdock").first();
    const box = await d.boundingBox();
    const over = await p.evaluate(() => {
      const k = document.querySelector("#top .kdock");
      const r = k.getBoundingClientRect();
      // Anything inside the dock that sticks out of it (clipped or crowded).
      return [...k.querySelectorAll(".td-tile, .dock-chip, .edit-btn, .td-showdesk")].filter((e) => {
        const x = e.getBoundingClientRect();
        return x.width && (x.left < r.left - 0.5 || x.right > r.right + 0.5 || x.top < r.top - 0.5 || x.bottom > r.bottom + 0.5);
      }).length;
    });
    console.log(size, "bar", box && Math.round(box.height), "width", box && Math.round(box.width), "items outside the bar", over);
    await d.screenshot({ path: `${out}/size-${size}-${w}.png` });
    if (size === "M") {
      await p.locator("#top .kdock .dock-edit").first().click();
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/edit-open-${w}.png`, clip: { x: 0, y: h - 260, width: w, height: 260 } });
      const kh = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--kdock-h") || getComputedStyle(document.querySelector("#top")).getPropertyValue("--kdock-h"));
      console.log("edit open; --kdock-h", kh.trim());
    }
    await ctx.close();
  }
  await b.close();
})();

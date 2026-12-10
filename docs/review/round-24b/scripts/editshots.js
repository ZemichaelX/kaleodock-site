// Round 24b (D): the Edit overlay at a size. Opens Edit from the hero dock, screenshots the
// page and the dock close up, and reports what is cut: the dock's items outside its visible
// box, the panel's last line and the Island against the panel's top, the setup code.
// Usage: PORT=3411 SIZE=1440x900 OUT=dir node editshots.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1440x900").split("x").map(Number);
  const out = process.env.OUT || "/tmp/editshots";
  require("fs").mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(2500);
  await p.locator('.kdock button:has-text("Edit")').first().click();
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/edit-${w}x${h}.png` });
  const dock = await p.locator(".kdock").first().boundingBox();
  if (dock) await p.screenshot({ path: `${out}/edit-dock-${w}x${h}.png`, clip: { x: Math.max(0, dock.x - 10), y: Math.max(0, dock.y - 20), width: Math.min(w - Math.max(0, dock.x - 10), dock.width + 20), height: dock.height + 30 } });
  const r = await p.evaluate(() => {
    const rect = (e) => e && e.getBoundingClientRect();
    const dock = document.querySelector(".kdock");
    const d = rect(dock);
    const items = [...dock.querySelectorAll("[data-dock-item], .dock-item")].map((e) => rect(e));
    const hidden = items.filter((r) => r.width > 0 && (r.right > d.right + 1 || r.left < d.left - 1)).length;
    const scrollers = [...dock.querySelectorAll("*")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible").map((e) => `${e.className.toString().slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`);
    const panel = document.querySelector(".edit-tray");
    const pr = rect(panel);
    const last = [...panel.querySelectorAll("p")].pop();
    const lr = rect(last);
    const isl = rect(document.querySelector("#top .isl"));
    const code = panel.querySelector("output.code-field");
    const badges = [...dock.querySelectorAll(".remove-badge")].map((e) => { const r = rect(e); return r.top < d.top || r.left < d.left; }).filter(Boolean).length;
    return {
      dock: [Math.round(d.left), Math.round(d.right)], items: items.length, itemsOutside: hidden, scrollers,
      panel: pr && [Math.round(pr.top), Math.round(pr.bottom)], vh: innerHeight,
      lastLine: lr && { text: last.textContent.slice(0, 40), bottom: Math.round(lr.bottom), clippedByPanel: lr.bottom > pr.bottom - 2, offScreen: lr.bottom > innerHeight },
      islandBottom: isl && Math.round(isl.bottom), gapIslandPanel: isl && pr && Math.round(pr.top - isl.bottom),
      code: code && { text: code.textContent, overflows: code.scrollWidth > code.clientWidth, ellipsis: getComputedStyle(code).textOverflow },
      badgesOutsideDock: badges,
      doneButton: dock.querySelector("button[aria-pressed='true'], .edit-btn.is-on")?.textContent,
    };
  });
  console.log(JSON.stringify(r));
  await b.close();
})();

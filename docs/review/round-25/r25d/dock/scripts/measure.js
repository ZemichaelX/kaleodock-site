// Round 25d (C): the natural (hugged) width of every dock tile, at 1x, per Scene, in the hero
// dock at 1920. Prints each chip's text and its content width, and the tray tiles' widths.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3423}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(3000);
  const seen = {};
  for (const k of ["0", "1", "2", "3", "4", "5", "6", "7"]) {
    if (k !== "0") {
      await p.keyboard.press(`Alt+Digit${k}`);
      await p.waitForTimeout(1500);
    }
    const r = await p.evaluate(() => {
      const out = [];
      document.querySelectorAll("#top .kdock .dock-chip").forEach((c) => {
        const z = c.firstElementChild;
        const root = z?.firstElementChild;
        if (!root) return;
        const zoom = parseFloat(getComputedStyle(z).zoom) || 1;
        const w0 = root.style.width;
        root.style.width = "max-content";
        const w = root.getBoundingClientRect().width / zoom;
        root.style.width = w0;
        out.push([root.textContent.trim().replace(/\s+/g, " ").slice(0, 40), Math.round(w * 10) / 10, Math.round(z.getBoundingClientRect().width / zoom)]);
      });
      document.querySelectorAll("#top .kdock [data-tile], #top .kdock [data-part]").forEach((t) => {
        out.push([`tile:${t.getAttribute("data-tile") || t.getAttribute("data-part")}`, Math.round(t.getBoundingClientRect().width * 10) / 10, Math.round(t.scrollWidth)]);
      });
      return out;
    });
    for (const [t, w, box] of r) seen[t] = [w, box];
  }
  // The Clock tile's natural width: its content hugged.
  const clock = await p.evaluate(() => {
    const t = document.querySelector('#top .kdock [data-tile="clock"]');
    if (!t) return null;
    const w0 = t.style.width;
    t.style.width = "max-content";
    const w = t.getBoundingClientRect().width;
    t.style.width = w0;
    return w;
  });
  for (const [t, [w, box]] of Object.entries(seen)) console.log(String(w).padStart(7), String(box).padStart(5), t);
  console.log("clock hug", clock);
  await b.close();
})();

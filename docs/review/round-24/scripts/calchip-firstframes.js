// Round 24: the hero dock's calendar chip on load. Cache off, CPU 4x; a probe injected before
// any page script reads the chip every animation frame (just before paint): its day tile and
// its title. EMPTY = the chip is on screen with a blank tile or title (the grey square).
// Usage: PORT=3411 SIZE=1440x900 [SCHEME=dark] node calchip-firstframes.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1440x900").split("x").map(Number);
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: process.env.SCHEME || "light" });
  await c.addInitScript(() => {
    const log = (window.__cal = []);
    const tick = () => {
      // The chip, found by its day tile (not its text, so an empty chip counts too).
      const day = document.querySelector(".kdock .dock-cal-day");
      const tile = day && day.parentElement;
      const chip = tile && tile.parentElement;
      if (chip) {
        const r = chip.getBoundingClientRect();
        const visible = r.width > 0 && r.height > 0 && r.top < innerHeight;
        log.push({ t: Math.round(performance.now()), visible, tile: (tile?.textContent || "").replace(/\s+/g, " ").trim(), title: (chip.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60) });
      }
      if (log.length < 400) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await p.goto(`http://localhost:${process.env.PORT || 3411}/`, { waitUntil: "load" });
  await p.waitForTimeout(4000);
  const log = await p.evaluate(() => window.__cal);
  const shown = log.filter((x) => x.visible);
  const empty = shown.filter((x) => !/\d/.test(x.tile) || x.title.replace(x.tile, "").trim().length < 3);
  console.log(`${w}x${h} ${process.env.SCHEME || "light"}: ${shown.length} frames with the chip on screen, ${empty.length} EMPTY`);
  console.log("first:", JSON.stringify(shown[0]));
  if (empty.length) console.log("empty e.g.:", JSON.stringify(empty[0]));
  await b.close();
})();

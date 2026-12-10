// Round 24b (C): what a Scene switch costs with a section's dock on screen. For each place (the
// hero, Seven moods, Before and after, Try it, Four kinds of glass), it walks there, then switches
// Scene seven times (Alt + 1 to 7, 1.2 s apart) and sums the main thread's long tasks.
// Run it against the build before and after the change, on the same machine.
// Usage: PORT=3413 SIZE=1440x900 node switchcost.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1440x900").split("x").map(Number);
  const b = await chromium.launch();
  const out = {};
  for (const id of ["top", "scenes", "compare", "try", "styles"]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.route("**/api.open-meteo.com/**", (x) => x.abort());
    await p.goto(`http://localhost:${process.env.PORT || 3413}/?nogl=1`, { waitUntil: "load" });
    await p.waitForTimeout(2000);
    const top = await p.evaluate((s) => document.getElementById(s).getBoundingClientRect().top + scrollY, id);
    let at = 0;
    while (Math.abs(top - at) > h / 2) {
      at += Math.sign(top - at) * (h / 2);
      await p.evaluate((y) => window.scrollTo(0, y), at);
      await p.waitForTimeout(100);
    }
    await p.evaluate((y) => window.scrollTo(0, y), id === "top" ? 0 : top + 200);
    await p.waitForTimeout(2000);
    await p.evaluate(() => {
      window.__long = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(e.duration))).observe({ type: "longtask" });
    });
    for (let k = 1; k <= 7; k++) {
      await p.keyboard.press(`Alt+Digit${k}`);
      await p.waitForTimeout(1200);
    }
    const long = await p.evaluate(() => window.__long);
    out[id] = { tasks: long.length, total: Math.round(long.reduce((a, x) => a + x, 0)), max: Math.round(Math.max(0, ...long)) };
    await p.close();
  }
  console.log(JSON.stringify(out));
  await b.close();
})();

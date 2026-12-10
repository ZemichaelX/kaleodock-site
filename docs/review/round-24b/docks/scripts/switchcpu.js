// Round 24b (C): the main thread's work for Scene switches with a section on screen, from Chrome's
// own counters (CDP Performance.getMetrics: script, layout and style time), which vary far less
// run to run than long tasks. Seven switches (Alt + 1 to 7) per place, RUNS times each.
// Usage: PORT=3413 RUNS=3 node switchcpu.js
const { chromium } = require("playwright");
(async () => {
  const runs = Number(process.env.RUNS || 3);
  const b = await chromium.launch();
  const res = {};
  for (let r = 0; r < runs; r++) {
    for (const id of ["top", "scenes", "compare", "try", "styles"]) {
      const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
      await p.route("**/api.open-meteo.com/**", (x) => x.abort());
      const cdp = await p.context().newCDPSession(p);
      await cdp.send("Performance.enable");
      await p.goto(`http://localhost:${process.env.PORT || 3413}/?nogl=1`, { waitUntil: "load" });
      await p.waitForTimeout(2000);
      const top = await p.evaluate((s) => document.getElementById(s).getBoundingClientRect().top + scrollY, id);
      let at = 0;
      while (Math.abs(top - at) > 450) {
        at += Math.sign(top - at) * 450;
        await p.evaluate((y) => window.scrollTo(0, y), at);
        await p.waitForTimeout(100);
      }
      await p.evaluate((y) => window.scrollTo(0, y), id === "top" ? 0 : top + 200);
      await p.waitForTimeout(2500);
      const m = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]));
      const work = (a, z) => Math.round(["ScriptDuration", "LayoutDuration", "RecalcStyleDuration"].reduce((t, n) => t + (z[n] - a[n]) * 1000, 0));
      // The same 7 s with no switch first (the live readings tick on their own), so the switches' share shows.
      const i0 = await m();
      await p.waitForTimeout(7000);
      const idle = work(i0, await m());
      const a = await m();
      for (let k = 1; k <= 7; k++) {
        await p.keyboard.press(`Alt+Digit${k}`);
        await p.waitForTimeout(1000);
      }
      const v = work(a, await m());
      (res[id] ??= []).push(v - idle);
      await p.close();
    }
  }
  const med = (xs) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)];
  console.log(JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, xs]) => [k, { runs: xs, median: med(xs) }]))));
  await b.close();
})();

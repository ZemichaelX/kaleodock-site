// Round 24b (C): does a dock face re-render on a hero Scene switch? With the section on screen
// (its LiveScope live), it records each face's host fiber props object, switches the Scene with
// Alt + a key, and checks whether React rendered the face again (a new props object on its bar)
// or bailed out (the same object). Also times the switch's long tasks.
// Usage: PORT=3413 SIZE=1440x900 node rerender.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1440x900").split("x").map(Number);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3413}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(2000);
  for (const id of ["compare", "styles", "setup", "scenes", "try"]) {
    const top = await p.evaluate((s) => document.getElementById(s).getBoundingClientRect().top + scrollY, id);
    let at = await p.evaluate(() => scrollY);
    while (Math.abs(top - at) > h / 2) {
      at += Math.sign(top - at) * (h / 2);
      await p.evaluate((y) => window.scrollTo(0, y), at);
      await p.waitForTimeout(100);
    }
    await p.evaluate((y) => window.scrollTo(0, y), top + 200);
    await p.waitForTimeout(1500);
    const before = await p.evaluate((s) => {
      const els = [...document.querySelectorAll(`#${s} .kd-face`)];
      window.__faces = els.map((el) => {
        const k = Object.keys(el).find((x) => x.startsWith("__reactFiber"));
        const f = el[k];
        return { f, props: f.memoizedProps, alt: f.alternate?.memoizedProps };
      });
      window.__long = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: "longtask" });
      return els.length;
    }, id);
    // Alt + 5 (Night), then back to the desktop with Alt + 0, a second apart.
    await p.keyboard.press("Alt+Digit5");
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() =>
      window.__faces.map(({ f, props }) => {
        const now = [f.memoizedProps, f.alternate?.memoizedProps];
        return now.every((x) => x === props || x === undefined) ? "kept" : "re-rendered";
      }),
    );
    const long = await p.evaluate(() => window.__long);
    console.log(`${id}: ${before} face(s) after Alt+5: ${r.join(", ")}; long tasks ${JSON.stringify(long)}`);
    await p.keyboard.press("Alt+Digit0");
    await p.waitForTimeout(1200);
  }
  await b.close();
})();

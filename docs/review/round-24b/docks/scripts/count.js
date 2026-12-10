// Round 24b (C): how many DOM nodes each dock face has (and how many of them are the tray tiles'
// hover cards), against the hero dock. Every node restyles when a Scene switch changes the page's tokens.
// Usage: PORT=3413 node count.js
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`http://localhost:${process.env.PORT || 3413}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(2000);
  for (const id of ["scenes", "compare", "try", "styles", "setup", "more"]) {
    const top = await p.evaluate((s) => document.getElementById(s).getBoundingClientRect().top + scrollY, id);
    for (let y = await p.evaluate(() => scrollY); Math.abs(top - y) > 450; y += Math.sign(top - y) * 450) {
      await p.evaluate((v) => scrollTo(0, v), y);
      await p.waitForTimeout(80);
    }
    await p.evaluate((v) => scrollTo(0, v), top);
    await p.waitForTimeout(1200);
    const r = await p.evaluate(
      (s) =>
        [...document.querySelectorAll(`#${s} .kd-face`)].map((d) => ({
          nodes: d.querySelectorAll("*").length,
          cards: [...d.querySelectorAll(".td-card")].reduce((a, c) => a + 1 + c.querySelectorAll("*").length, 0),
        })),
      id,
    );
    console.log(id, JSON.stringify(r));
  }
  console.log("hero", await p.evaluate(() => document.querySelector("#top .kdock").querySelectorAll("*").length));
  await b.close();
})();

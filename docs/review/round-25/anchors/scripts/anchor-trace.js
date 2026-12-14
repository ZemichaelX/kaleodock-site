// Round 25: where does a nav anchor land? Clicks a nav link and logs, every 100 ms for 6 s,
// the scroll position, the target heading's top and the page height, at CPU 4x.
// node anchor-trace.js [base] [from] [label] [W]x[H]
const { chromium } = require("playwright");
const [BASE = "http://localhost:3411", FROM = "/widgets", LABEL = "Pricing", SIZE = "1440x900"] = process.argv.slice(2);
const [W, H] = SIZE.split("x").map(Number);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await p.goto(BASE + FROM, { waitUntil: "load" });
  await p.waitForTimeout(1500);
  if (W < 1024) { await p.click(".topnav-menu"); await p.waitForTimeout(400); await p.locator(".menu-sheet a", { hasText: LABEL }).first().click({ noWaitAfter: true }); }
  else await p.locator(".topnav .nav-links a", { hasText: LABEL }).first().click({ noWaitAfter: true });
  const id = { Pricing: "pricing", FAQ: "faq", Scenes: "scenes" }[LABEL];
  const t0 = Date.now();
  const log = [];
  while (Date.now() - t0 < 20000) {
    const r = await p.evaluate((id) => {
      const s = document.getElementById(id);
      const h = s?.querySelector("h1, h2");
      const nav = document.querySelector(".topnav")?.getBoundingClientRect();
      return { y: Math.round(scrollY), sec: s ? Math.round(s.getBoundingClientRect().top) : null, head: h ? Math.round(h.getBoundingClientRect().top) : null, navBottom: nav ? Math.round(nav.bottom) : null, docH: document.documentElement.scrollHeight, path: location.pathname + location.hash };
    }, id);
    log.push({ t: Date.now() - t0, ...r });
    await p.waitForTimeout(100);
  }
  // Only the rows where something moved, and the last one.
  let prev = "";
  for (const [i, r] of log.entries()) {
    const k = JSON.stringify({ ...r, t: 0 });
    if (k !== prev || i === log.length - 1) console.log(JSON.stringify(r));
    prev = k;
  }
  await b.close();
})();

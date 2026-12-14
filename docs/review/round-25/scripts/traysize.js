const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [w, h] of [[390, 844], [1536, 816], [1366, 768]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const cdp = await p.context().newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.goto("http://localhost:3412/?checkout=1&glassdebug&glassguard=off", { waitUntil: "load" });
    await p.waitForTimeout(5000);
    await p.evaluate(() => {
      window.__s = [];
      const t0 = performance.now();
      const tick = () => {
        const tray = document.querySelector("#top .edit-tray");
        const dock = document.querySelector("#top .kdock.is-wide");
        if (tray && !tray.hidden) {
          const r = tray.getBoundingClientRect(), d = dock.getBoundingClientRect();
          window.__s.push([Math.round(performance.now() - t0), Math.round(r.top), Math.round(r.bottom), Math.round(d.top), getComputedStyle(tray).opacity.slice(0, 4)]);
        }
        if (performance.now() - t0 < 900) requestAnimationFrame(tick);
      };
      document.querySelector("#top [data-edit-toggle]").click();
      requestAnimationFrame(tick);
    });
    await p.waitForTimeout(1500);
    const s = await p.evaluate(() => window.__s);
    const bottoms = [...new Set(s.map((x) => x[2]))];
    console.log(`${w}x${h}: frames ${s.length}, tray bottoms seen ${JSON.stringify(bottoms)}, first ${JSON.stringify(s[0])}, last ${JSON.stringify(s[s.length - 1])}, gap to dock at end ${s[s.length - 1][3] - s[s.length - 1][2]}`);
    console.log("   first frames:", JSON.stringify(s.slice(0, 4)));
    await p.close();
  }
  await b.close();
})();

const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [w, h] of [[390, 844], [1366, 768], [1536, 816], [1920, 1080]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto("http://localhost:3412/?checkout=1&glassdebug&glassguard=off", { waitUntil: "load" });
    await p.waitForTimeout(4000);
    const read = () => p.evaluate(() => {
      const layer = document.querySelector("#top .dock-layer"), dock = document.querySelector("#top .kdock.is-wide"), tray = document.querySelector("#top .edit-tray");
      const cs = getComputedStyle(layer);
      return { editH: layer.style.getPropertyValue("--kdock-edit-h"), liveH: layer.style.getPropertyValue("--kdock-h"), dockRectH: Math.round(dock.getBoundingClientRect().height * 10) / 10, dockTop: Math.round(dock.getBoundingClientRect().top), zoom: dock.style.zoom, trayBottomLayout: tray ? Math.round(tray.offsetTop + tray.offsetHeight) : null, trayStyleBottom: tray?.style.bottom };
    });
    const rest = await read();
    await p.click("#top [data-edit-toggle]");
    await p.waitForTimeout(1200);
    const ed = await read();
    console.log(w, "rest", JSON.stringify(rest));
    console.log(w, "edit", JSON.stringify(ed));
    await p.close();
  }
  await b.close();
})();

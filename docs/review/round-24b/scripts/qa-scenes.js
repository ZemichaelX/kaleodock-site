// Round 24b QA: the hero in every Scene (Alt+0..7) and the Edit overlay, at a size; contact
// sheets per size. Reports horizontal overflow and anything of the hero's text or dock cut
// at the viewport's edges. Usage: PORT=3411 SIZES=1440x900,1536x816,1920x1080,390x844 OUT=dir node qa-scenes.js
const { chromium, devices } = require("playwright");
const fs = require("fs");
(async () => {
  const out = process.env.OUT || "/tmp/qa";
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  for (const s of (process.env.SIZES || "1440x900").split(",")) {
    const [w, h] = s.split("x").map(Number);
    const phone = w < 768;
    const c = await b.newContext(phone ? { ...devices["Pixel 7"], viewport: { width: w, height: h } } : { viewport: { width: w, height: h } });
    const p = await c.newPage();
    await p.route("**/api.open-meteo.com/**", (x) => x.abort());
    await p.goto(`http://localhost:${process.env.PORT || 3411}/?nogl=1${process.env.Q || ""}`, { waitUntil: "load" });
    await p.waitForTimeout(2500);
    const report = [];
    for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
      if (phone) {
        const keys = p.locator(".hk-keys button, [class*=hk-keys] button");
        if ((await keys.count()) > k) await keys.nth(k).click().catch(() => {});
      } else await p.keyboard.press(`Alt+${k}`);
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${out}/${w}x${h}-scene${k}.png` });
      report.push(await p.evaluate((k) => {
        const over = document.documentElement.scrollWidth - innerWidth;
        const cut = [...document.querySelectorAll("#top .hi-title, #top .hc-sub, #top .kdock, #top .isl, .topnav")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => e.className.toString().slice(0, 30));
        return { k, scene: document.documentElement.dataset.scene, over, cut };
      }, k));
    }
    if (!phone || true) {
      await p.keyboard.press("Alt+0");
      await p.waitForTimeout(1200);
      const edit = p.locator('.kdock button:has-text("Edit"), .kdock button[aria-label="Edit the dock"]').first();
      if (await edit.count()) { await edit.click(); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${w}x${h}-edit.png` }); }
    }
    console.log(s, JSON.stringify(report.filter((r) => r.over > 0 || r.cut.length)), "scenes:", report.map((r) => r.scene).join(","));
    await c.close();
  }
  await b.close();
})();

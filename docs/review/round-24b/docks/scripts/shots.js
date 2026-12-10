// Round 24b (C): every dock on the home page, at a size. Screenshots the hero dock and each
// section that shows a dock (whole section, JPEG), with an optional Scene picked (Alt + key).
// Usage: PORT=3413 SIZE=1440x900 OUT=dir TAG=before SCENE=4 ONLY=scenes,try node shots.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1440x900").split("x").map(Number);
  const out = process.env.OUT || "/tmp/docks";
  const tag = process.env.TAG || "shot";
  const only = (process.env.ONLY || "").split(",").filter(Boolean);
  require("fs").mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3413}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(2500);
  if (process.env.SCENE) {
    await p.keyboard.press(`Alt+Digit${process.env.SCENE}`);
    await p.waitForTimeout(1500);
  }
  const sfx = `${tag}-${w}x${h}${process.env.SCENE ? `-s${process.env.SCENE}` : ""}`;
  const hero = await p.locator("#top .kdock").first().boundingBox();
  if (hero && (!only.length || only.includes("hero")))
    await p.locator("#top .kdock").first().screenshot({ path: `${out}/hero-dock-${sfx}.jpg`, type: "jpeg", quality: 85 });
  for (const id of ["scenes", "compare", "try", "styles", "setup", "more"]) {
    if (only.length && !only.includes(id)) continue;
    const el = p.locator(`#${id}`).first();
    if (!(await el.count())) continue;
    // Walk down to it so lazy parts mount on the way, then settle on its top.
    const top = await p.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().top + scrollY, `#${id}`);
    let at = await p.evaluate(() => scrollY);
    while (Math.abs(top - at) > h / 2) {
      at += Math.sign(top - at) * (h / 2);
      await p.evaluate((y) => window.scrollTo(0, y), at);
      await p.waitForTimeout(120);
    }
    await p.evaluate((y) => window.scrollTo(0, y), top);
    await p.waitForTimeout(1800);
    const box = await el.boundingBox();
    if (!box) {
      console.log(`no box: ${id}`);
      continue;
    }
    try {
      await el.screenshot({ path: `${out}/${id}-${sfx}.jpg`, type: "jpeg", quality: 82, timeout: 8000 });
    } catch (e) {
      console.log(`${id}: ${String(e).split("\n")[0]}`, JSON.stringify(box));
    }
  }
  if (errors.length) console.log("errors:", errors.slice(0, 5).join("\n"));
  await b.close();
})();

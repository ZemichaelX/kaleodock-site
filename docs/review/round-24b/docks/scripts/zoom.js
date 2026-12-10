// Round 24b (C): close-ups of the docks at 2x (device pixels), to compare their parts with the hero's.
// Usage: PORT=3413 SIZE=1440x900 OUT=dir TAG=after [SCENE=4] [STYLE=solid] node zoom.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1440x900").split("x").map(Number);
  const out = process.env.OUT || "/tmp/docks";
  const tag = process.env.TAG || "zoom";
  require("fs").mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3413}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(2500);
  if (process.env.SCENE) {
    await p.keyboard.press(`Alt+Digit${process.env.SCENE}`);
    await p.waitForTimeout(1500);
  }
  const sfx = `${tag}-${w}x${h}${process.env.SCENE ? `-s${process.env.SCENE}` : ""}`;
  const shots = [
    ["hero", "top", "#top .kdock"],
    ["scenes", "scenes", "#scenes .kd-face"],
    ["compare", "compare", "#compare .ba-frame"],
    ["try", "try", "#try .kd-face"],
    ["styles", "styles", "#styles ul"],
    ["setup", "setup", "#setup .kd-face"],
    ["more-search", "more", "#more .mtt-card:nth-child(3) .mtt-art"],
  ];
  for (const [name, section, sel] of shots) {
    // Walk down to the section first: the sections below the hero mount as they come near.
    const sTop = await p.evaluate((id) => document.getElementById(id).getBoundingClientRect().top + scrollY, section);
    let y0 = await p.evaluate(() => scrollY);
    while (Math.abs(sTop - y0) > h / 2) {
      y0 += Math.sign(sTop - y0) * (h / 2);
      await p.evaluate((y) => window.scrollTo(0, y), y0);
      await p.waitForTimeout(120);
    }
    await p.evaluate((y) => window.scrollTo(0, y), sTop);
    await p.waitForTimeout(1200);
    const el = p.locator(sel).first();
    if (!(await el.count())) {
      console.log(`missing ${name}`);
      continue;
    }
    const top = await p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
    let at = await p.evaluate(() => scrollY);
    while (Math.abs(top - h / 2 - at) > h / 2) {
      at += Math.sign(top - h / 2 - at) * (h / 2);
      await p.evaluate((y) => window.scrollTo(0, y), at);
      await p.waitForTimeout(120);
    }
    await p.evaluate((y) => window.scrollTo(0, y), Math.max(0, top - h / 2));
    await p.waitForTimeout(1500);
    try {
      // The setup and styles docks are scaled pictures: shoot their box, not the 1x face.
      const target = name === "setup" ? p.locator("#setup .kd-face").first().locator("xpath=../../..") : el;
      await target.screenshot({ path: `${out}/zoom-${name}-${sfx}.jpg`, type: "jpeg", quality: 85, timeout: 8000 });
    } catch (e) {
      console.log(`${name}: ${String(e).split("\n")[0]}`);
    }
  }
  if (errors.length) console.log("errors:", errors.slice(0, 5).join("\n"));
  await b.close();
})();

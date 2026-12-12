// Round 25d (C): every dock on the site, at a size and theme, with 2x close-ups of each dock.
// Hero over a light (Focus, Alt+1), a dark (Night, Alt+5) and a busy (Code, Alt+6) wallpaper;
// the section docks (Seven moods, Before and after, Try it, Four kinds of glass, Set up, More)
// and the /wallpapers header and /thanks docks.
// Usage: PORT=3423 SIZE=1536x816 THEME=light OUT=dir TAG=after [ONLY=hero,scenes,...] [GL=1] node docks.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1536x816").split("x").map(Number);
  const theme = process.env.THEME || "light";
  const out = process.env.OUT || "/tmp/docks";
  const tag = process.env.TAG || "shot";
  const only = (process.env.ONLY || "").split(",").filter(Boolean);
  const want = (k) => !only.length || only.includes(k);
  const port = process.env.PORT || 3423;
  const q = process.env.GL ? "?glassdebug&glassguard=off" : "?nogl=1";
  require("fs").mkdirSync(out, { recursive: true });
  const args = process.env.GL ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] : [];
  const b = await chromium.launch({ args });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: theme });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  const sfx = `${tag}-${w}x${h}-${theme}`;
  const shoot = async (loc, name) => {
    try {
      await loc.screenshot({ path: `${out}/${name}-${sfx}.png`, timeout: 8000 });
    } catch (e) {
      console.log(`${name}: ${String(e).split("\n")[0]}`);
    }
  };
  if (want("hero") || ["scenes", "compare", "try", "styles", "setup", "more"].some(want)) {
    await p.goto(`http://localhost:${port}/${q}`, { waitUntil: "load" });
    await p.waitForTimeout(3000);
  }
  if (want("hero")) {
    for (const [key, name] of [["", "rest"], ["1", "focus-light"], ["5", "night-dark"], ["6", "code-busy"]]) {
      if (key) {
        await p.keyboard.press(`Alt+Digit${key}`);
        await p.waitForTimeout(2200);
      }
      await shoot(p.locator("#top .kdock").first(), `hero-${name}`);
    }
    await p.keyboard.press("Alt+Digit0");
    await p.waitForTimeout(1500);
  }
  for (const id of ["scenes", "compare", "try", "styles", "setup", "more"]) {
    if (!want(id)) continue;
    const el = p.locator(`#${id}`).first();
    if (!(await el.count())) continue;
    const top = await p.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().top + scrollY, `#${id}`);
    let at = await p.evaluate(() => scrollY);
    while (Math.abs(top - at) > h / 2) {
      at += Math.sign(top - at) * (h / 2);
      await p.evaluate((y) => window.scrollTo(0, y), at);
      await p.waitForTimeout(100);
    }
    await p.evaluate((y) => window.scrollTo(0, y), top);
    await p.waitForTimeout(1800);
    const faces = p.locator(`#${id} .kd-face`);
    const n = await faces.count();
    for (let i = 0; i < Math.min(n, 4); i++) {
      const f = faces.nth(i);
      if (!(await f.isVisible())) continue;
      await f.scrollIntoViewIfNeeded().catch(() => {});
      await p.waitForTimeout(300);
      await shoot(f, `${id}-dock${i}`);
    }
  }
  for (const [route, name] of [["/wallpapers", "wallpapers"], ["/thanks", "thanks"]]) {
    if (!want(name)) continue;
    await p.goto(`http://localhost:${port}${route}${q}`, { waitUntil: "load" });
    await p.waitForTimeout(2500);
    const f = p.locator(".kd-face").first();
    if (await f.count()) {
      await f.scrollIntoViewIfNeeded().catch(() => {});
      await p.waitForTimeout(400);
      await shoot(f, `${name}-dock`);
    } else console.log(`no dock on ${route}`);
  }
  if (errors.length) console.log("errors:", errors.slice(0, 5).join("\n"));
  await b.close();
})();

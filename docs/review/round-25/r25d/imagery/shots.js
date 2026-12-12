// Lane D (round 25c) imagery shots: node shots.js <port> <outdir> [filter]
// Viewport screenshots of every spot where UI sits on a wallpaper (the spots the owner named,
// and the other wallpaper-backed UI on the same pages). Scenes are switched with Alt+key.
const { chromium } = require("playwright");
const [port = "3424", out = "before", only = ""] = process.argv.slice(2);
const base = `http://localhost:${port}`;
const SIZES = (process.env.SIZES || "1366x768,1536x816,1920x1080,390x844").split(",").map((s) => s.split("x").map(Number));
const Q = "?glassdebug&glassguard=off";
// key: Alt+digit to pick a Scene first ("" = desktop). off: px down from the element's top. dark: dark colour scheme.
const SPOTS = [
  { name: "widgets-hero", path: "/widgets", sel: "header.wpg-hero" },
  { name: "widgets-desks", path: "/widgets", sel: "#cat-builders, .wpg-desk, [data-cat]", off: 0 },
  { name: "home-hero", path: "/", sel: "#top" },
  { name: "home-hero-focus", path: "/", sel: "#top", key: "1" },
  { name: "home-hero-code", path: "/", sel: "#top", key: "6" },
  { name: "home-hero-dark", path: "/", sel: "#top", dark: true },
  { name: "home-scenes", path: "/", sel: "#scenes", off: 200 },
  { name: "home-everyday", path: "/", sel: "#everyday", off: 200 },
  { name: "home-compare", path: "/", sel: "#compare", off: 200 },
  { name: "home-try", path: "/", sel: "#try", off: 120 },
  { name: "home-try-code", path: "/", sel: "#try", off: 120, key: "6" },
  { name: "home-try-focus", path: "/", sel: "#try", off: 120, key: "1" },
  { name: "home-everyday-focus", path: "/", sel: "#everyday", off: 200, key: "1" },
  { name: "home-wallpapers", path: "/", sel: "#wallpapers", off: 120 },
  { name: "home-widgets", path: "/", sel: "#widgets", off: 120 },
  { name: "home-more", path: "/", sel: "#more", off: 120 },
  { name: "home-styles", path: "/", sel: "#styles", off: 60 },
  { name: "home-setup", path: "/", sel: "#setup", off: 160 },
  { name: "home-styles-night", path: "/", sel: "#styles", off: 60, key: "5" },
  { name: "home-setup-game", path: "/", sel: "#setup", off: 160, key: "2" },
  { name: "wallpapers-top", path: "/wallpapers", sel: "body" },
  { name: "wallpapers-top-dark", path: "/wallpapers", sel: "body", dark: true },
  { name: "wallpapers-desktop", path: "/wallpapers", sel: "text=Four petals", off: -200 },
];
(async () => {
  const fs = require("fs");
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [w, h] of SIZES) {
    for (const s of SPOTS) {
      if (only && !only.split(",").some((o) => s.name.includes(o))) continue;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: s.dark ? "dark" : "light" });
      const page = await ctx.newPage();
      await page.goto(base + s.path + Q, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      if (s.key) {
        await page.keyboard.press(`Alt+${s.key}`);
        await page.waitForTimeout(1500);
      }
      const el = page.locator(s.sel).first();
      if (!(await el.count())) { console.log("missing", s.name, w); await ctx.close(); continue; }
      const top = await el.evaluate((n) => n.getBoundingClientRect().top + window.scrollY);
      await page.evaluate((y) => { document.documentElement.style.scrollBehavior = "auto"; window.scrollTo(0, y); }, Math.max(0, top + (s.off || 0)));
      await page.waitForTimeout(1600);
      await page.evaluate(async () => { await Promise.all([...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); })))); });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${s.name}-${w}x${h}.png` }) /* converted to .webp for the repo */;
      await ctx.close();
    }
  }
  await browser.close();
})();

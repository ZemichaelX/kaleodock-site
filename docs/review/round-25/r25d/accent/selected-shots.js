// Round 25c lane B: every page control's accent and every single-select control's selected
// state, at rest, in two Scenes (Desktop and Chill or Code), on a light and a dark system.
// Logs each selected element's fill, ink and their contrast; saves a crop of each.
// Usage: BASE=http://localhost:3422 node selected-shots.js
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const BASE = process.env.BASE || "http://localhost:3422";
const OUT = path.join(__dirname, "selected");
fs.mkdirSync(OUT, { recursive: true });

const HOME = [
  ["hero-glass", "#top [role=radiogroup] [aria-checked=true]", "#top [role=radiogroup]"],
  ["scene-keys", ".hk-keys .hc-seg-key.is-active", ".hk-keys"],
  ["nav-cta", ".topnav .btn-primary", ".topnav"],
  ["moods-keys", ".md-keys .md-key.is-on", ".md-keys"],
  ["tryit-tabs", "#try .tt-tab.is-on", "#try .tt-tabs"],
  ["tryit-play", "#try .tt-play", "#try .tt-play"],
  ["widgets-filter", "#widgets .kseg [aria-checked=true]", "#widgets .kseg"],
  ["wallpapers-inuse", "#wallpapers .lw-wp-badge", "#wallpapers .lw-wp-tile[data-on]"],
  ["styles-inuse", "#styles .lw-use.is-on", "#styles li:has(.lw-use.is-on)"],
  ["under-1", "#light .lw-under", "#light .lw-under"],
  ["setup-node", "#setup .lw-node", "#setup .lw-node"],
  ["setup-open", "#setup .lw-mark", "#setup .lw-mock-card"],
  ["setup-key", "#setup .lw-key.is-on", "#setup [role=group]"],
  ["pricing-buy", "#pricing .btn-primary, #pricing .ls-btn", "#pricing .btn-primary, #pricing .ls-btn"],
  ["closing-cta", ".cband .ls-btn, .cband .cband-btn", ".cband .ls-btn, .cband .cband-btn"],
];
const PAGES = {
  "/widgets": [
    ["nav-cta", ".topnav .btn-primary", ".topnav"],
    ["groups", ".wpg-groups [aria-checked=true]", ".wpg-groups"],
    ["filters", ".wpg-seg [aria-checked=true]", ".wpg-bar-filters"],
    ["closing-cta", ".cband .ls-btn", ".cband .ls-btn"],
  ],
  "/wallpapers": [
    ["nav-cta", ".topnav .btn-primary", ".topnav"],
    ["apply-to", ".wph [role=radiogroup] [aria-checked=true]", ".wph [role=radiogroup]"],
    ["tones", ".wpx-tones [aria-pressed=true]", ".wpx-tones"],
    ["inuse", ".wpx-badge", ".wpx-tile.is-on"],
  ],
  "/docs": [["tabs", ".lgl-tabs [aria-current]", ".lgl-tabs"], ["nav-active", ".nav-links a[aria-current]", ".topnav"]],
  "/changelog": [["tabs", ".lgl-tabs [aria-current]", ".lgl-tabs"], ["nav-active", ".nav-links a[aria-current]", ".topnav"]],
  "/roadmap": [["nav-active", ".nav-links a[aria-current]", ".topnav"]],
  "/terms": [["tabs", ".lgl-tabs [aria-current]", ".lgl-tabs"], ["nav-cta", ".topnav .btn-primary", ".topnav"]],
};

function parse(c) {
  const m = c.match(/[\d.]+/g);
  return m ? m.map(Number) : null;
}
function lum([r, g, b]) {
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

async function shoot(page, tag, list) {
  for (const [name, sel, area] of list) {
    const el = page.locator(sel).first();
    if (!(await el.count())) {
      console.log(`${tag} ${name}: (not found)`);
      continue;
    }
    await el.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(400);
    const info = await el.evaluate((e) => {
      const cs = getComputedStyle(e);
      // A separate pill under the label: the fill is on the pill.
      const pill = e.querySelector(".kd-sel-pill") || e.parentElement?.querySelector(":scope > .hc-seg-pill, :scope > .tt-tab-pill");
      const bg = cs.backgroundColor !== "rgba(0, 0, 0, 0)" ? cs.backgroundColor : pill ? getComputedStyle(pill).backgroundColor : cs.backgroundColor;
      return { bg, fg: cs.color, tone: e.closest("[data-tone]")?.dataset.tone };
    });
    const bg = parse(info.bg);
    const fg = parse(info.fg);
    const cr = bg && fg && (bg[3] === undefined || bg[3] > 0.95) ? ratio(bg, fg).toFixed(2) : "-";
    console.log(`${tag} ${name}: tone=${info.tone} fill=${info.bg} ink=${info.fg} contrast=${cr}`);
    const box = await page.locator(area).first().boundingBox();
    if (box) {
      const vp = page.viewportSize();
      const x = Math.max(0, box.x - 12), y = Math.max(0, box.y - 12);
      const w = Math.min(vp.width - x, box.width + 24), h = Math.min(vp.height - y, box.height + 24);
      if (w > 4 && h > 4) await page.screenshot({ path: path.join(OUT, `${tag}-${name}.png`), clip: { x, y, width: w, height: h } });
    }
  }
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 1536, height: 816 }, colorScheme: scheme });
    const page = await ctx.newPage();
    for (const scene of [null, "4", "6"]) {
      await page.goto(`${BASE}/?glassdebug&glassguard=off`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1200);
      if (scene) {
        await page.keyboard.down("Alt");
        await page.keyboard.press(scene);
        await page.keyboard.up("Alt");
        await page.waitForTimeout(2200);
      }
      // Mount the deferred sections: walk down the page once.
      for (let y = 0, H = await page.evaluate(() => document.documentElement.scrollHeight); y < H; y += 700) {
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(600);
      const tag = `home-${scheme}-${scene ? { 4: "chill", 6: "code" }[scene] : "desktop"}`;
      await shoot(page, tag, HOME);
    }
    if (scheme === "light")
      for (const [route, list] of Object.entries(PAGES)) {
        await page.goto(`${BASE}${route}?glassdebug&glassguard=off`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        await shoot(page, `${route.slice(1)}`, list);
      }
    await ctx.close();
  }
  await browser.close();
})();

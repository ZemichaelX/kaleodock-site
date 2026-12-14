// Round 25 (tone): contrast of the floating elements and the hero, from screenshots.
// node docs/review/round-25/tone/scripts/tone-probe.js <base> <out.json> [case ...]
// Cases (all by default):
//   wallpapers  the nav while scrolling /wallpapers (every 120 px, over the dark and light tiles), 1440x900 and 390x844
//   widgets     the nav over every desk on /widgets (desk top under the nav, and its middle), 1440x900, 1536x816, 1920x1080, 390x844
//   btt         back-to-top over every section of /, /widgets and /wallpapers, 1440x900 and 390x844
//   menu        the phone menu open: / at rest, /wallpapers and /widgets scrolled, 390x844, light and dark scheme
//   switch      the hero and the nav sampled through the 8 Scene switches (WebGL, swiftshader), 1440x900
//   pick        a light-to-dark and a dark-to-light wallpaper pick from the dock's picker, sampled through the fade
//   firstpaint  the hero and the nav in the first frames (cache off, CPU 4x), light and dark scheme, 1440x900 and 390x844
// Writes every sample to out.json and prints the worst per element and case.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { measure, worst, NAV, BTT, MENU, HERO } = require("./measure");

const BASE = process.argv[2] || "http://localhost:3415";
const OUT = process.argv[3] || "/tmp/tone-probe.json";
const CASES = process.argv.slice(4);
const want = (c) => !CASES.length || CASES.includes(c);
const TONES = require(path.resolve(__dirname, "../../../../../src/lib/wallpaperTones.json"));
const GL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

const all = [];
const log = (c, where, res) => {
  for (const r of res) all.push({ case: c, where, ...r });
};

async function newPage(b, w, h, scheme = "light") {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  return { ctx, p };
}

async function scrollTo(p, y) {
  await p.evaluate((y) => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
  }, y);
  await p.waitForTimeout(260);
}

async function caseWallpapers(b) {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ]) {
    const { ctx, p } = await newPage(b, w, h);
    await p.goto(`${BASE}/wallpapers`, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= Math.min(H, 9000); y += 120) {
      await scrollTo(p, y);
      log("wallpapers", `${w} y${y}`, await measure(p, NAV));
    }
    await ctx.close();
  }
}

async function caseWidgets(b) {
  for (const [w, h] of [
    [1440, 900],
    [1536, 816],
    [1920, 1080],
    [390, 844],
  ]) {
    const { ctx, p } = await newPage(b, w, h);
    await p.goto(`${BASE}/widgets`, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    const desks = await p.evaluate(() => [...document.querySelectorAll(".wpg-desk")].map((d) => ({ top: d.getBoundingClientRect().top + scrollY, h: d.offsetHeight, tone: d.dataset.tone })));
    for (const [i, d] of desks.entries())
      for (const off of [-20, 40, Math.round(d.h / 2)]) {
        await scrollTo(p, Math.max(0, d.top + off - 40));
        await p.waitForTimeout(200);
        log("widgets", `${w}x${h} desk${i}(${d.tone}) +${off}`, await measure(p, NAV));
      }
    await ctx.close();
  }
}

async function caseBtt(b) {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ])
    for (const route of ["/", "/widgets", "/wallpapers"]) {
      const { ctx, p } = await newPage(b, w, h);
      await p.goto(`${BASE}${route}?nogl=1`, { waitUntil: "networkidle" });
      await p.waitForTimeout(600);
      // Scroll the whole page once so every deferred section mounts.
      const H0 = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < H0; y += 700) await p.evaluate((y) => window.scrollTo(0, y), y);
      await p.waitForTimeout(800);
      const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (let y = h * 1.2; y <= H; y += 160) {
        await scrollTo(p, y);
        const tone = await p.evaluate(() => {
          const b = document.querySelector(".back-to-top");
          if (!b) return null;
          const r = b.getBoundingClientRect();
          const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((e) => !b.contains(e) && e !== b);
          const s = under?.closest("section, header, footer, [data-tone]");
          return s ? `${s.tagName.toLowerCase()}#${s.id || ""}.${[...s.classList].slice(0, 2).join(".")}` : "?";
        });
        log("btt", `${w} ${route} y${Math.round(y)} over ${tone}`, await measure(p, BTT));
      }
      await ctx.close();
    }
}

async function caseMenu(b) {
  for (const scheme of ["light", "dark"])
    for (const [route, frac] of [
      ["/", 0],
      ["/", 0.35],
      ["/wallpapers", 0.3],
      ["/widgets", 0.25],
      ["/docs", 0],
    ]) {
      const { ctx, p } = await newPage(b, 390, 844, scheme);
      await p.goto(`${BASE}${route}${route === "/" ? "?nogl=1" : ""}`, { waitUntil: "networkidle" });
      await p.waitForTimeout(600);
      if (frac) {
        const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        await scrollTo(p, Math.round(H * frac));
      }
      await p.click(".topnav-menu");
      await p.waitForTimeout(400);
      log("menu", `${scheme} ${route} ${Math.round(frac * 100)}%`, [...(await measure(p, MENU)), ...(await measure(p, NAV))]);
      await ctx.close();
    }
}

async function caseSwitch(b) {
  for (const q of ["?glassdebug&glassguard=off", "?nogl=1"]) {
    const { ctx, p } = await newPage(b, 1440, 900);
    await p.goto(`${BASE}/${q}`, { waitUntil: "load" });
    await p.waitForTimeout(3000);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) {
      await p.keyboard.press(`Alt+${k}`);
      const t0 = Date.now();
      for (const at of [40, 150, 260, 400, 700, 1300]) {
        const wait = at - (Date.now() - t0);
        if (wait > 0) await p.waitForTimeout(wait);
        const dt = Date.now() - t0;
        log("switch", `${q.includes("nogl") ? "css" : "gl"} Alt+${k} +${dt}ms`, await measure(p, [...HERO, ...NAV]));
      }
    }
    await ctx.close();
  }
}

async function casePick(b) {
  for (const q of ["?glassdebug&glassguard=off", "?nogl=1"]) {
    const { ctx, p } = await newPage(b, 1440, 900);
    await p.goto(`${BASE}/${q}`, { waitUntil: "load" });
    await p.waitForTimeout(3000);
    const open = async () => {
      if (await p.$(".wpk-panel .wpk-grid")) return;
      await p.click('button[aria-label^="Wallpaper:"]');
      await p.waitForTimeout(600);
    };
    await open();
    // Tiles and their measured tone (the area behind the Island, else the whole).
    const tiles = await p.evaluate(() => [...document.querySelectorAll(".wpk-grid button[data-id]")].map((b) => b.dataset.id));
    // The Desktop set opens first: Four petals (light) and its night pair (dark); else the measured tones.
    const KNOWN = { "desktop/four-petals": "light", "desktop/four-petals-night": "dark" };
    const toneOf = (id) => {
      if (KNOWN[id]) return KNOWN[id];
      const t = TONES[`/painted/${id}.webp`];
      return t ? (t.top?.tone ?? t.tone) : null;
    };
    const light = tiles.find((id) => toneOf(id) === "light");
    const dark = tiles.find((id) => toneOf(id) === "dark");
    if (!light || !dark) {
      console.log("pick: no light and dark tile in the first set", tiles.slice(0, 6));
      await ctx.close();
      continue;
    }
    const pick = async (id, label, sample) => {
      await open();
      await p.click(`.wpk-grid button[data-id="${id}"]`);
      const t0 = Date.now();
      if (!sample) return p.waitForTimeout(2000);
      for (const at of [60, 160, 260, 360, 500, 800, 1500]) {
        const wait = at - (Date.now() - t0);
        if (wait > 0) await p.waitForTimeout(wait);
        log("pick", `${q.includes("nogl") ? "css" : "gl"} ${label} +${Date.now() - t0}ms`, await measure(p, [...HERO, ...NAV]));
      }
    };
    await pick(light, "to light", false);
    await pick(dark, "light-to-dark", true);
    await pick(light, "dark-to-light", true);
    await ctx.close();
  }
}

const PROBE_INIT = () => {
  window.__frames = 0;
  const f = () => {
    window.__frames++;
    if (window.__frames < 600) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
};

async function caseFirstPaint(b) {
  for (const scheme of ["light", "dark"])
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
    ])
      for (const route of (process.env.ROUTES || "/,/wallpapers,/widgets,/docs,/terms").split(",")) {
        const { ctx, p } = await newPage(b, w, h, scheme);
        await ctx.addInitScript(PROBE_INIT);
        const cdp = await ctx.newCDPSession(p);
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await p.goto(`${BASE}${route}`, { waitUntil: "commit" });
        // The first frames that have the nav and (on home) the headline.
        await p.waitForSelector(".topnav .nav-end", { state: "attached", timeout: 20000 });
        for (let i = 0; i < 4; i++) {
          const fr = await p.evaluate(() => window.__frames);
          log("firstpaint", `${scheme} ${w} ${route} frame${fr}`, await measure(p, route === "/" ? [...HERO, ...NAV] : NAV));
          await p.waitForTimeout(i < 2 ? 50 : 600);
        }
        await ctx.close();
      }
}

(async () => {
  const b = await chromium.launch();
  const bgl = await chromium.launch({ args: GL_ARGS });
  const t0 = Date.now();
  if (want("wallpapers")) await caseWallpapers(b);
  if (want("widgets")) await caseWidgets(b);
  if (want("btt")) await caseBtt(b);
  if (want("menu")) await caseMenu(b);
  if (want("switch")) await caseSwitch(bgl);
  if (want("pick")) await casePick(bgl);
  if (want("firstpaint")) await caseFirstPaint(b);
  await b.close();
  await bgl.close();
  fs.writeFileSync(OUT, JSON.stringify(all, null, 1));
  // Summary: per case, the worst sample per element and how many samples fail.
  const cases = [...new Set(all.map((r) => r.case))];
  for (const c of cases) {
    const rs = all.filter((r) => r.case === c);
    const fails = rs.filter((r) => !r.ok);
    console.log(`\n== ${c}: ${rs.length} samples, ${fails.length} under threshold`);
    const w = worst(rs);
    for (const [name, r] of Object.entries(w)) {
      const at = rs.find((x) => x === r);
      console.log(`  ${name.padEnd(14)} worst ${String(r.p5).padStart(5)}:1 (min ${r.min}, need ${r.need}) at ${at.where} "${r.label}"`);
    }
  }
  console.log(`\n${((Date.now() - t0) / 1000) | 0}s`);
})();

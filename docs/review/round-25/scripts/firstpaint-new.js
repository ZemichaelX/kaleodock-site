// Round 25: first-paint probe for the new pages (Docs, a guide, Changelog, Roadmap) and
// /widgets with the Request a widget band, in light and dark colour schemes.
// node docs/review/round-25/scripts/firstpaint-new.js [base]
//
// Cache disabled, CPU 4x slower (CDP). A script injected before any page script logs
// every frame from the first rAF: the page's background, the h1's ink and opacity, the
// nav's visibility, whether the web fonts are in, and the h1's box. A frame FAILS when:
// - the h1 is visible and its ink has the same tone as the background behind it (a flash
//   of unreadable text), or
// - the page background's tone changes after the first painted frame (a theme flash), or
// - the nav or the h1 disappears after it was shown.
// Layout shift (CLS, from PerformanceObserver) is reported too; over 0.02 fails.
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3411";
const PAGES = ["/docs", "/docs/install", "/changelog", "/roadmap", "/widgets"];
const SIZES = [
  [1440, 900],
  [390, 844],
];

const probe = () => {
  const lum = (c) => {
    const m = c.match(/[\d.]+/g);
    if (!m) return null;
    const [r, g, b, a = 1] = m.map(Number);
    if (a < 0.05) return null;
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const bgBehind = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== "none" && e !== el) return { img: true };
      const l = lum(s.backgroundColor);
      if (l !== null) return { l };
    }
    return { l: lum(getComputedStyle(document.documentElement).backgroundColor) ?? 1 };
  };
  window.__fp = [];
  window.__cls = 0;
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  } catch {}
  const tick = () => {
    const h1 = document.querySelector("main h1, h1");
    const nav = document.querySelector(".topnav");
    const body = document.body;
    const rec = { t: Math.round(performance.now()), fonts: document.fonts?.status };
    if (body) rec.page = lum(getComputedStyle(body).backgroundColor);
    if (h1) {
      const s = getComputedStyle(h1);
      let op = 1;
      for (let e = h1; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      const r = h1.getBoundingClientRect();
      rec.h1 = { ink: lum(s.color), op: Math.round(op * 100) / 100, vis: s.visibility, y: Math.round(r.top), h: Math.round(r.height), font: s.fontFamily.split(",")[0] };
      rec.behind = bgBehind(h1);
    }
    if (nav) {
      const s = getComputedStyle(nav);
      rec.nav = s.visibility !== "hidden" && +s.opacity > 0.05 && nav.getBoundingClientRect().height > 0;
    }
    window.__fp.push(rec);
    if (window.__fp.length < 240) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

(async () => {
  const b = await chromium.launch();
  let fails = 0;
  for (const scheme of ["light", "dark"])
    for (const [w, h] of SIZES)
      for (const path of PAGES) {
        const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1 });
        await ctx.addInitScript(probe);
        const p = await ctx.newPage();
        const cdp = await ctx.newCDPSession(p);
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await p.goto(BASE + path, { waitUntil: "load" });
        await p.waitForTimeout(2500);
        const { fp, cls } = await p.evaluate(() => ({ fp: window.__fp, cls: window.__cls }));
        const bad = [];
        const first = fp.find((r) => r.page != null);
        let navSeen = false, h1Seen = false;
        for (const r of fp) {
          if (first && r.page != null && Math.abs(r.page - first.page) > 0.25) bad.push(`t${r.t}: page tone changed ${first.page.toFixed(2)} -> ${r.page.toFixed(2)}`);
          if (r.h1 && r.h1.op > 0.3 && r.h1.vis !== "hidden" && r.h1.ink != null && !r.behind?.img && r.behind?.l != null) {
            const dark = (l) => l < 0.195;
            if (dark(r.h1.ink) === dark(r.behind.l)) bad.push(`t${r.t}: h1 ink ${r.h1.ink.toFixed(2)} on ${r.behind.l.toFixed(2)}`);
          }
          if (r.nav) navSeen = true;
          else if (navSeen && r.nav === false) bad.push(`t${r.t}: nav hidden after shown`);
          const h1On = r.h1 && r.h1.op > 0.3 && r.h1.vis !== "hidden";
          if (h1On) h1Seen = true;
          else if (h1Seen && r.h1) bad.push(`t${r.t}: h1 hidden after shown`);
        }
        if (cls > 0.02) bad.push(`CLS ${cls.toFixed(3)}`);
        const fontsAt = fp.find((r) => r.fonts === "loaded")?.t;
        const firstH1 = fp.find((r) => r.h1 && r.h1.op > 0.3);
        console.log(`${scheme.padEnd(5)} ${`${w}x${h}`.padEnd(9)} ${path.padEnd(14)} frames ${fp.length}, first h1 frame t${firstH1?.t ?? "-"} (${firstH1?.h1.font ?? "-"}), fonts loaded t${fontsAt ?? "-"}, CLS ${cls.toFixed(3)}: ${bad.length ? "FAIL " + [...new Set(bad)].slice(0, 3).join("; ") : "ok"}`);
        if (bad.length) fails++;
        await ctx.close();
      }
  await b.close();
  console.log(fails ? `${fails} case(s) failed` : "all cases ok");
})();

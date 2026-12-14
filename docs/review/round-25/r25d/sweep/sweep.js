// Round 25c sweep: every route at 1366x768, 1536x816, 1920x1080 and 390x844, Light and Dark,
// scrolled a screen at a time. At each step: sideways scroll, visible text or controls cut by
// the viewport's right edge, text clipped by its own box, nav links overlapping, and a
// screenshot. node sweep.js <base> <shotDir> [routes,comma,separated] [sizes]
const { chromium } = require("playwright");
const fs = require("fs");
const BASE = process.argv[2] || "http://localhost:3412";
const OUT = process.argv[3] || "/tmp/sweep";
const GUIDES = ["install", "license-key", "scenes", "keyboard-shortcuts", "hide-the-dock", "bring-back-the-taskbar", "move-to-a-new-pc", "privacy"].map((g) => `/docs/${g}`);
const ROUTES = (process.argv[4] || ["/", "/widgets", "/wallpapers", "/docs", ...GUIDES, "/changelog", "/roadmap", "/thanks", "/privacy", "/terms", "/refund"].join(",")).split(",");
const SIZES = (process.argv[5] || "1366x768,1536x816,1920x1080,390x844").split(",").map((s) => s.split("x").map(Number));
fs.mkdirSync(OUT, { recursive: true });

const check = () => {
  const vw = document.documentElement.clientWidth;
  const sideways = document.documentElement.scrollWidth > vw + 1;
  const vis = (el) => {
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && +s.opacity > 0.05 && !el.closest("[aria-hidden=true],[inert],[hidden]");
  };
  const cut = [], clipped = [];
  for (const el of document.querySelectorAll("a, button, p, h1, h2, h3, h4, li, span, input, label, td, th")) {
    const q = el.getBoundingClientRect();
    if (q.width === 0 || q.height === 0 || q.bottom < 0 || q.top > innerHeight) continue;
    if (!vis(el)) continue;
    if (q.right > vw + 1 && q.left < vw) {
      let scroller = false;
      for (let a = el.parentElement; a; a = a.parentElement) {
        const o = getComputedStyle(a);
        if (/(auto|scroll|hidden|clip)/.test(o.overflowX) && a.getBoundingClientRect().right <= vw + 1) { scroller = true; break; }
      }
      if (!scroller) cut.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)} "${(el.textContent || "").trim().slice(0, 24)}"`);
    }
    // Text clipped by its own box (no ellipsis, no scroller): a leaf with text whose content overflows.
    if (el.children.length === 0 && (el.textContent || "").trim().length > 1) {
      const s = getComputedStyle(el);
      const hidesX = /(hidden|clip)/.test(s.overflowX), hidesY = /(hidden|clip)/.test(s.overflowY);
      if (((hidesX && el.scrollWidth > el.clientWidth + 1 && s.textOverflow !== "ellipsis") || (hidesY && el.scrollHeight > el.clientHeight + 2 && !/line-clamp/.test(el.className) && s.webkitLineClamp === "none")))
        clipped.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)} "${el.textContent.trim().slice(0, 24)}"`);
    }
  }
  const links = [...document.querySelectorAll(".topnav a, .topnav button")].filter((e) => e.getBoundingClientRect().width > 0 && vis(e));
  let overlap = 0;
  for (let i = 0; i < links.length; i++)
    for (let j = i + 1; j < links.length; j++) {
      const a = links[i].getBoundingClientRect(), c = links[j].getBoundingClientRect();
      if (links[i].contains(links[j]) || links[j].contains(links[i])) continue;
      if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) overlap++;
    }
  return { sideways, cut, clipped, navOverlap: overlap, height: document.documentElement.scrollHeight };
};

(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const rows = [];
  for (const theme of ["light", "dark"])
    for (const [w, h] of SIZES) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: "no-preference" });
      const p = await ctx.newPage();
      for (const route of ROUTES) {
        try {
          await p.goto(BASE + route + (route.includes("?") ? "&" : "?") + "glassdebug&glassguard=off", { waitUntil: "load", timeout: 60000 });
        } catch (e) { rows.push({ route, size: `${w}x${h}`, theme, error: String(e).slice(0, 80) }); continue; }
        await p.mouse.move(2, 2);
        await p.waitForTimeout(2500);
        const name = `${route === "/" ? "home" : route.slice(1).replace(/\//g, "-")}-${w}-${theme}`;
        let y = 0, step = 0, H = await p.evaluate(() => document.documentElement.scrollHeight);
        const issues = { sideways: false, cut: new Set(), clipped: new Set(), navOverlap: 0 };
        while (step < 40) {
          await p.evaluate((yy) => window.scrollTo({ top: yy, behavior: "instant" }), y);
          await p.waitForTimeout(700);
          const r = await p.evaluate(check);
          issues.sideways ||= r.sideways; r.cut.forEach((c) => issues.cut.add(c)); r.clipped.forEach((c) => issues.clipped.add(c)); issues.navOverlap = Math.max(issues.navOverlap, r.navOverlap);
          await p.screenshot({ path: `${OUT}/${name}-${String(step).padStart(2, "0")}.jpg`, type: "jpeg", quality: 70 });
          H = r.height;
          if (y + h >= H - 2) break;
          y = Math.min(y + h - 80, H - h);
          step++;
        }
        const row = { route, size: `${w}x${h}`, theme, steps: step + 1, sideways: issues.sideways, cut: [...issues.cut], clipped: [...issues.clipped], navOverlap: issues.navOverlap };
        rows.push(row);
        console.log(`${theme.padEnd(5)} ${row.size.padEnd(10)} ${route.padEnd(30)} steps=${row.steps} sideways=${row.sideways} cut=${row.cut.length} clipped=${row.clipped.length} navOverlap=${row.navOverlap}${row.cut.length + row.clipped.length ? "  " + [...row.cut, ...row.clipped].slice(0, 4).join(" | ") : ""}`);
      }
      await ctx.close();
    }
  await b.close();
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(rows, null, 1));
})();

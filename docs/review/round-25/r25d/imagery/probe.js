// Lane D (round 25c): where the wallpaper's subject lands under the UI, measured.
//   node probe.js <port> [filter] [sizes]
// For each spot: the wallpaper <img> on screen (its file, its box after object-fit, object-position
// and transform), the subject's box in that file (SUBJECT, measured by eye on a 10% grid and with
// subject.py), mapped onto the page, and each UI element's overlap with it (px and % of the element).
// Prints one line per UI element that overlaps, and a summary per spot. Exit code 0 always.
const { chromium } = require("playwright");
const [port = "3424", only = "", sizesArg] = process.argv.slice(2);
const base = `http://localhost:${port}`;
const SIZES = (sizesArg || process.env.SIZES || "1366x768,1536x816,1920x1080,390x844").split(",").map((s) => s.split("x").map(Number));
const Q = "?glassdebug&glassguard=off";
/** Subject boxes [x0, y0, x1, y1] in each file, 0..1 (the sculpture itself, not its rays or reflection). */
const SUBJECT = [
  [/scenes\/code\/hero-1440/, [0.43, 0.46, 0.67, 0.9]],
  [/scenes\/code\/hero-1920/, [0.43, 0.46, 0.67, 0.9]],
  [/scenes\/code\/hero-390/, [0.5, 0.72, 0.94, 0.92]],
  [/scenes\/code\/desk-/, [0.1, 0.18, 0.36, 0.7]],
  [/scenes\/code\/wall-/, [0.59, 0.16, 0.87, 0.74]],
  [/scenes\/focus\/hero-390/, [0.51, 0.726, 1.0, 0.906]],
  [/scenes\/focus\/hero-1440/, [0.62, 0.55, 0.93, 0.86]],
  [/scenes\/focus\/desk-/, [0.09, 0.31, 0.41, 0.7]],
  [/scenes\/focus\/wall-/, [0.09, 0.31, 0.41, 0.7]],
  [/scenes\/game\/desk-/, [0.05, 0.03, 0.39, 0.75]],
  [/desktop\/four-petals-(light|dark)\/wall-/, [0.51, 0.53, 0.74, 0.88]],
  [/desktop\/four-petals-(light|dark)\/thumb/, [0.5, 0.54, 0.76, 0.9]],
  [/desktop\/four-petals-(light|dark)\/hero-390/, [0.54, 0.76, 0.94, 0.91]],
  [/desktop\/four-petals-(light|dark)\/hero-1440/, [0.55, 0.55, 0.8, 0.88]],
  [/scenes\/game\/wall-/, [0.6, 0.03, 0.95, 0.75]],
  [/scenes\/chill\/desk-/, [0.04, 0.3, 0.37, 0.67]],
  [/scenes\/chill\/wall-/, [0.57, 0.22, 0.93, 0.62]],
  [/scenes\/night\/(desk|wall)-/, [0.08, 0.1, 0.35, 0.67]],
  [/scenes\/stream\/desk-/, [0.0, 0.35, 0.48, 0.75]],
  [/scenes\/create\/(desk|wall)-/, [0.1, 0.12, 0.42, 0.78]],
];
const SPOTS = [
  { name: "widgets-hero", path: "/widgets", box: "header.wpg-hero", img: "header.wpg-hero img", ui: [".wpg-hero-copy > *", ".wpg-hero-widgets > *", ".wpg-hero-foot > *", "header.wpg-hero .island, header.wpg-hero [data-island]"] },
  ...[["focus", "1"], ["game", "2"], ["stream", "3"], ["chill", "4"], ["night", "5"], ["create", "7"]].map(([n, k]) => ({ name: `try-${n}`, path: "/", key: k, pre: "#try", box: "#try .wcrop, #try .isolate", img: "#try img.wcrop-img, #try .isolate img", ui: ["#try .kwidget", "#try .kg", "#try .glass", "#try .hk-keys", "#try [class*='kdock']"] })),
  { name: "try-code", path: "/", key: "6", pre: "#try", box: "#try .wcrop, #try .isolate", img: "#try img.wcrop-img, #try .isolate img", ui: ["#try .kwidget", "#try .kg", "#try .glass", "#try .hk-keys", "#try [class*='kdock']"] },
  { name: "hero-focus", path: "/", key: "1", box: "#top .desktop", img: "#top .desktop img", ui: ["#top .tray", "#top .hero-col", "#top .kwidget", "#top [class*='kdock']", "#top .hk-keys"] },
  { name: "hero-desktop", path: "/", box: "#top .desktop", img: "#top .desktop img", ui: ["#top .tray", "#top .hero-col", "#top .kwidget", "#top [class*='kdock']", "#top .hk-keys"] },
  { name: "wallpapers", path: "/wallpapers", box: "header.wph, .wph", img: ".wph .wph-wall-full", ui: [".wph .wph-glass", ".wph-dockrow .kdock-glass, .wph-dockrow [class*='kdock']"] },
  { name: "everyday-focus", path: "/", key: "1", box: "#everyday", img: "#everyday img", ui: ["#everyday .kg", "#everyday .glass", "#everyday .kwidget", "#everyday [class*='qs-']"] },
];
const mapRect = (r, b) => ({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 });
(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [w, h] of SIZES) {
    for (const s of SPOTS) {
      if (only && !only.split(",").some((o) => s.name.includes(o))) continue;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(base + s.path + Q, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      if (s.key) { await page.keyboard.press(`Alt+${s.key}`); await page.waitForTimeout(1400); }
      // Deferred sections mount near the viewport: scroll their section in first.
      if (s.pre) { await page.evaluate((sel) => { document.documentElement.style.scrollBehavior = "auto"; const n = document.querySelector(sel); if (n) scrollTo(0, n.getBoundingClientRect().top + scrollY); }, s.pre); await page.waitForTimeout(1500); }
      const box = page.locator(s.box).first();
      if (!(await box.count())) { console.log(`${s.name} ${w}x${h}: no box`); await ctx.close(); continue; }
      const top = await box.evaluate((n) => n.getBoundingClientRect().top + scrollY);
      await page.evaluate((y) => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, y); }, Math.max(0, top - 80));
      await page.waitForTimeout(1500);
      const res = await page.evaluate(({ s }) => {
        const boxEl = document.querySelector(s.box);
        const B = boxEl.getBoundingClientRect();
        // The wallpaper: the largest loaded, visible img in the box.
        const imgs = [...document.querySelectorAll(s.img)].filter((i) => i.naturalWidth && getComputedStyle(i).opacity !== "0" && i.getBoundingClientRect().width > 100);
        // The newest layer (last in the DOM) among the largest: a Scene switch fades the new one in over the last.
        const ar = (i) => Math.round(i.getBoundingClientRect().width * i.getBoundingClientRect().height / 1000);
        const big = Math.max(...imgs.map(ar));
        const img = imgs.filter((i) => ar(i) === big).pop();
        if (!img) return { err: "no img" };
        const cs = getComputedStyle(img);
        // The drawn image's box: object-fit cover/fill inside the element's layout box, then its transform.
        const L = { x: img.offsetLeft, y: img.offsetTop };
        const el = img.getBoundingClientRect();
        const bw = img.offsetWidth, bh = img.offsetHeight;
        let iw = bw, ih = bh, ox = 0, oy = 0;
        if (cs.objectFit === "cover") {
          const k = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
          iw = img.naturalWidth * k; ih = img.naturalHeight * k;
          const [px, py] = cs.objectPosition.split(" ").map((v, i) => (v.endsWith("%") ? (parseFloat(v) / 100) * ((i ? bh : bw) - (i ? ih : iw)) : parseFloat(v)));
          ox = px; oy = py;
        }
        // Map through the transform with the bounding rect (scale/translate only).
        const sx = el.width / bw, sy = el.height / bh;
        const tr = (x, y) => [el.left + x * sx, el.top + y * sy];
        const [ix0, iy0] = tr(ox, oy), [ix1, iy1] = tr(ox + iw, oy + ih);
        const ui = [];
        for (const sel of s.ui) for (const n of document.querySelectorAll(sel)) {
          const r = n.getBoundingClientRect();
          if (r.width < 8 || r.height < 8 || getComputedStyle(n).visibility === "hidden") continue;
          if (r.bottom < B.top || r.top > B.bottom) continue;
          const label = (n.getAttribute("aria-label") || n.textContent || n.className || "").toString().replace(/\s+/g, " ").trim().slice(0, 28);
          ui.push({ sel, label, r: { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } });
        }
        return { src: img.currentSrc.replace(location.origin, ""), B: { x0: B.left, y0: B.top, x1: B.right, y1: B.bottom }, I: { x0: ix0, y0: iy0, x1: ix1, y1: iy1 }, ui };
      }, { s });
      if (res.err) { console.log(`${s.name} ${w}x${h}: ${res.err}`); await ctx.close(); continue; }
      const sub = SUBJECT.find(([re]) => re.test(res.src));
      if (!sub) { console.log(`${s.name} ${w}x${h}: no subject box for ${res.src}`); await ctx.close(); continue; }
      const [a, b, c, d] = sub[1];
      const I = res.I, iw = I.x1 - I.x0, ih = I.y1 - I.y0;
      const S = { x0: I.x0 + a * iw, y0: I.y0 + b * ih, x1: I.x0 + c * iw, y1: I.y0 + d * ih };
      // The visible part of the subject (inside the box).
      const V = { x0: Math.max(S.x0, res.B.x0), y0: Math.max(S.y0, res.B.y0), x1: Math.min(S.x1, res.B.x1), y1: Math.min(S.y1, res.B.y1) };
      const area = (r) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
      const shown = area(V) / area(S);
      let worst = 0, total = 0;
      const hits = [];
      for (const u of res.ui) {
        const o = { x0: Math.max(u.r.x0, V.x0), y0: Math.max(u.r.y0, V.y0), x1: Math.min(u.r.x1, V.x1), y1: Math.min(u.r.y1, V.y1) };
        const ov = area(o);
        if (ov > 0) { const pct = ov / area(u.r); worst = Math.max(worst, pct); total += ov; hits.push(`    ${u.label.padEnd(28)} ${Math.round(ov)} px2 (${(pct * 100).toFixed(1)}% of it)`); }
      }
      const f = (r) => `${Math.round(r.x0 - res.B.x0)},${Math.round(r.y0 - res.B.y0)} to ${Math.round(r.x1 - res.B.x0)},${Math.round(r.y1 - res.B.y0)}`;
      console.log(`${s.name} ${w}x${h}: ${res.src.split("?")[0]} subject ${f(S)} (in box), ${(shown * 100).toFixed(0)}% on screen; UI over it: ${hits.length} elements, worst ${(worst * 100).toFixed(1)}%`);
      if (hits.length) console.log(hits.join("\n"));
      await ctx.close();
    }
  }
  await browser.close();
})();

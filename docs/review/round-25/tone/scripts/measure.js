// Round 25 (tone): text and icon contrast measured from screenshots, against the pixels
// actually behind each glyph run.
//
// The targets' glyphs are hidden (injected CSS: -webkit-text-fill-color transparent, icons
// visibility hidden; `color` and its transitions are left alone) and the viewport is
// screenshotted: that shot is what sits behind the text (glass, blur, wallpaper, page). Right
// after the shot, still hidden, each target's computed ink (colour x alpha x the opacity of
// every ancestor) and its boxes are read, so the ink and the background are from the same moment.
// Every pixel inside the target's line boxes (Range client rects; an icon's own box) is a
// background sample; the ink composited over each sample gives a ratio per pixel. A target's
// score is the 5th percentile of those ratios (its worst realistic patch; the minimum is
// reported too). Thresholds: 4.5:1 text, 3:1 display text (24px+, or 18.66px+ bold) and icons.
const sharp = require("sharp");

const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Reads targets in the page: boxes and ink. sel: [{ name, css, kind: "text"|"icon" }]. */
async function readTargets(page, groups, hidden = false) {
  return page.evaluate(({ groups, hidden }) => {
    const parse = (c) => {
      const m = c.match(/[\d.]+/g);
      if (!m) return null;
      const [r, g, b, a = 1] = m.map(Number);
      return [r, g, b, a];
    };
    const out = [];
    const vw = innerWidth;
    const vh = innerHeight;
    for (const g of groups) {
      document.querySelectorAll(g.css).forEach((el, i) => {
        const s = getComputedStyle(el);
        // Icons are hidden by the probe itself while it reads them.
        if ((s.visibility === "hidden" && !(hidden && g.kind === "icon")) || s.display === "none") return;
        let op = 1;
        for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
        if (op < 0.05) return;
        let rects = [];
        if (g.kind === "icon") rects = [el.getBoundingClientRect()];
        else {
          const r = document.createRange();
          r.selectNodeContents(el);
          rects = [...r.getClientRects()];
        }
        rects = rects
          .map((r) => ({ x: Math.max(0, Math.floor(r.left)), y: Math.max(0, Math.floor(r.top)), x1: Math.min(vw, Math.ceil(r.right)), y1: Math.min(vh, Math.ceil(r.bottom)) }))
          .filter((r) => r.x1 - r.x >= 2 && r.y1 - r.y >= 2);
        if (!rects.length) return;
        const fs = parseFloat(s.fontSize);
        const fw = +s.fontWeight || 400;
        const large = g.kind === "text" && (fs >= 24 || (fs >= 18.66 && fw >= 700));
        const ink = parse(g.kind === "icon" ? s.color : s.color);
        if (!ink || ink[3] === 0) return;
        out.push({ name: g.name, i, kind: g.kind, large, ink, op, rects, label: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24) });
      });
    }
    return out;
  }, { groups, hidden });
}

const HIDE = (groups) =>
  groups.map((g) => `${g.css}, ${g.css} * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }`).join("\n") +
  "\n" +
  groups
    .filter((g) => g.kind === "icon")
    .map((g) => `${g.css} { visibility: hidden !important; }`)
    .join("\n");

/** Contrast of one ink over the shot's pixels in a target's boxes. */
function score(data, W, C, t, ink) {
  const a = ink[3] * t.op;
  const [ir, ig, ib] = ink;
  const vals = [];
  let bgSum = 0;
  for (const r of t.rects)
    for (let y = r.y; y < r.y1; y++)
      for (let x = r.x; x < r.x1; x++) {
        const k = (y * W + x) * C;
        const br = data[k];
        const bg = data[k + 1];
        const bb = data[k + 2];
        const lb = lum(br, bg, bb);
        bgSum += lb;
        const li = lum(ir * a + br * (1 - a), ig * a + bg * (1 - a), ib * a + bb * (1 - a));
        vals.push(ratio(li, lb));
      }
  if (!vals.length) return null;
  vals.sort((p, q) => p - q);
  return { p5: vals[Math.floor(vals.length * 0.05)], min: vals[0], bg: bgSum / vals.length, inkLum: lum(ir, ig, ib) };
}

/**
 * Measures the groups now. Returns per-target results. The ink is read just before the shot and
 * just after it: when the two differ (a tone changing, or its 120 ms crossfade, while the shot
 * was taken), the shot's moment holds one of them or a step between, so the sample is scored
 * with each and marked `straddle`, its ratio the better of the two.
 */
async function measure(page, groups) {
  const before = await readTargets(page, groups);
  const tag = await page.addStyleTag({ content: HIDE(groups) });
  const png = await page.screenshot({ animations: "allow" });
  const targets = await readTargets(page, groups, true);
  await tag.evaluate((n) => n.remove());
  if (!targets.length) return [];
  const pre = new Map(before.map((t) => [`${t.name}|${t.i}`, t.ink]));
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const C = info.channels;
  const res = [];
  for (const t of targets) {
    const now = score(data, W, C, t, t.ink);
    if (!now) continue;
    const was = pre.get(`${t.name}|${t.i}`);
    const straddle = !!was && was.some((v, k) => Math.abs(v - t.ink[k]) > (k === 3 ? 0.05 : 8));
    const then = straddle ? score(data, W, C, t, was) : null;
    const s = then && then.p5 > now.p5 ? then : now;
    const need = t.kind === "icon" || t.large ? 3 : 4.5;
    // The other ink's ratio on the same mean background: a sample under the threshold where the
    // other ink would pass is a wrong tone; where neither would (a crossfade's middle), it is not.
    const other = s.inkLum > 0.18 ? ratio(lum(22, 24, 27), s.bg) : ratio(lum(244, 241, 234), s.bg);
    res.push({ name: t.name, label: t.label, kind: t.large ? "display" : t.kind, need, p5: +s.p5.toFixed(2), min: +s.min.toFixed(2), bg: +s.bg.toFixed(3), ink: +s.inkLum.toFixed(3), other: +other.toFixed(2), straddle, ok: s.p5 >= need });
  }
  return res;
}

/** Worst result per group name. */
function worst(results) {
  const by = {};
  for (const r of results) if (!by[r.name] || r.p5 < by[r.name].p5) by[r.name] = r;
  return by;
}

const NAV = [
  { name: "nav logo", css: ".topnav .fan-word", kind: "text" },
  { name: "nav links", css: ".topnav .nav-links a", kind: "text" },
  { name: "nav refund", css: ".topnav .refund-note", kind: "text" },
  { name: "nav menu icon", css: ".topnav .topnav-menu svg", kind: "icon" },
];
const BTT = [{ name: "back-to-top", css: ".back-to-top.is-shown:not(.is-blocked) svg", kind: "icon" }];
const MENU = [
  { name: "menu links", css: ".menu-sheet .menu-link", kind: "text" },
  { name: "menu more", css: ".menu-sheet .menu-more a", kind: "text" },
];
const HERO = [
  { name: "hero title", css: "#top .hi-title", kind: "text" },
  { name: "hero sub", css: "#top .hc-sub", kind: "text" },
  { name: "hero pills", css: "#top .site-pill", kind: "text" },
];

module.exports = { measure, worst, NAV, BTT, MENU, HERO };

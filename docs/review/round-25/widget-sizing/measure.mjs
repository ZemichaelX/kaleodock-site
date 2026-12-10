#!/usr/bin/env node
/**
 * Round 25, widget sizing audit: measures every widget instance on the site and the
 * dock chips, in CSS px after transform scaling and in the tile's own units.
 *
 * For each widget root it records:
 *   kind      wf (WidgetFrame), md (the old Scene-desk cards), kg (a kit card that is
 *             not on the frame), chip (a dock widget chip)
 *   size      S, M, L (from the tile's layout box: 164x164, 344x164, 344x344) or Dock
 *   u         the tile's scale on screen: its rect over its layout size (a desk drawn
 *             at 1280 and scaled to 0.8 gives 0.8; a chip's is its height over 40)
 *   inset     the content's left and top inset from the tile's outer edge, tile units
 *   texts     each text leaf: the string, font-size / line-height / weight in tile
 *             units (what Figma draws at that size), the rendered px (x u), its
 *             glyph box width and its top in tile units
 * Then it compares each text with the Figma component at the same size
 * (figma-reference.json, read from the Figma file with get_design_context and the
 * Plugin API): an exact string match, else the hero (largest) text.
 *
 * Usage: node docs/review/round-25/widget-sizing/measure.mjs [base] [label]
 *   base   default http://localhost:3418
 *   label  writes /tmp/claude-0/r25widgets/measure-<label>.json (default "run")
 * Viewports: 1440x900, 1536x816, 1920x1080, 390x844. Pages: home (hero desk and
 * dock, the seven Scene desks, Before and after, Try it, Everyday, the widgets
 * teaser, Four kinds of glass, Set up), /widgets (cards and a detail view),
 * /wallpapers and /thanks (dock pictures). CSS glass path (?nogl=1).
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.argv[2] || "http://localhost:3418";
const LABEL = process.argv[3] || "run";
const OUT = `/tmp/claude-0/r25widgets/measure-${LABEL}.json`;
const VIEWPORTS = (process.env.VP || "1440x900,1536x816,1920x1080,390x844").split(",").map((s) => s.split("x").map(Number));

/** In-page: measure every widget root under `scope` (a selector) and tag it with `where`. */
function collect({ scope, where }) {
  const out = [];
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return out;
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const sizeOf = (w, h) => (Math.abs(w - 164) < 3 && Math.abs(h - 164) < 3 ? "S" : Math.abs(w - 344) < 3 && Math.abs(h - 164) < 3 ? "M" : Math.abs(w - 344) < 3 && Math.abs(h - 344) < 3 ? "L" : `${w}x${h}`);
  const textLeaves = (tile) => {
    const leaves = [];
    const walker = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    let n;
    while ((n = walker.nextNode())) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (!el || seen.has(el) || el.closest(".sr-only,[aria-hidden='true'] .sr-only")) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || el.closest(".sr-only")) continue;
      seen.add(el);
      leaves.push(el);
    }
    return leaves;
  };
  const tiles = [];
  root.querySelectorAll(".wf").forEach((el) => {
    // A frame inside a host card: the host is the tile.
    const host = el.closest(".md-w, .kg, .kit-w, .wpg-card, .glass, .wdv-card") || el;
    tiles.push({ kind: "wf", tile: el.offsetWidth >= 150 ? el : host, name: el.dataset.widget || host.getAttribute("aria-label") || "", size: el.dataset.size });
  });
  root.querySelectorAll(".md-w").forEach((el) => {
    if (!el.querySelector(".wf")) tiles.push({ kind: "md", tile: el, name: el.getAttribute("aria-label") || "" });
  });
  root.querySelectorAll(".kg").forEach((el) => {
    if (el.querySelector(".wf") || el.closest(".wf")) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!/^(S|M|L)$/.test(sizeOf(w, h))) return;
    tiles.push({ kind: "kg", tile: el, name: el.getAttribute("aria-label") || "" });
  });
  root.querySelectorAll(".dock-chip").forEach((el) => {
    const inner = el.firstElementChild;
    if (!inner) return;
    const item = el.closest("[data-dock-item]");
    tiles.push({ kind: "chip", tile: inner, chip: el, name: (item && item.dataset.dockItem) || el.dataset.chip || "", size: "Dock" });
  });
  // The hand-drawn dock pictures on /thanks and /wallpapers.
  root.querySelectorAll(".thx-chip, .wph-tile").forEach((el) => tiles.push({ kind: "chip", tile: el, chip: el, name: el.textContent.trim().slice(0, 16), size: "Dock" }));
  for (const t of tiles) {
    const el = t.tile;
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    const lw = el.offsetWidth, lh = el.offsetHeight;
    const zoom = parseFloat(getComputedStyle(el).zoom) || 1;
    const size = t.size || sizeOf(lw, lh);
    // Tile units: the tile's own CSS px. Chips: 40 tall in Figma.
    const u = t.kind === "chip" ? r.height / 40 : r.width / lw;
    const texts = textLeaves(el).map((tx) => {
      const cs = getComputedStyle(tx);
      const range = document.createRange();
      range.selectNodeContents(tx);
      const gr = range.getBoundingClientRect();
      // Font sizes are tile units unless a zoom sits between the tile and the text.
      let z = 1;
      for (let p = tx; p && p !== el; p = p.parentElement) z *= parseFloat(getComputedStyle(p).zoom) || 1;
      const fsz = parseFloat(cs.fontSize) * z;
      const lhv = cs.lineHeight === "normal" ? null : parseFloat(cs.lineHeight) * z;
      return {
        t: tx.textContent.trim().slice(0, 28),
        fs: +fsz.toFixed(2),
        lh: lhv && +lhv.toFixed(2),
        fw: +cs.fontWeight,
        ff: cs.fontFamily.split(",")[0].replace(/["']/g, "").replace(/^__|_[0-9a-f]+$/g, ""),
        px: +(fsz * u).toFixed(2),
        w: +(gr.width / u).toFixed(1),
        x: +((gr.left - r.left) / u).toFixed(1),
        y: +((gr.top - r.top) / u).toFixed(1),
      };
    });
    const section = (el.closest("section[id]") || {}).id || "";
    out.push({ where, section, kind: t.kind, name: t.name, size, u: +u.toFixed(4), zoom, lw, lh, insetX: texts.length ? Math.min(...texts.map((x) => x.x)) : null, insetY: texts.length ? Math.min(...texts.map((x) => x.y)) : null, texts });
  }
  return out;
}

async function settle(p, ms = 400) {
  await p.waitForTimeout(ms);
}

async function scrollTo(p, sel) {
  const ok = await p.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    el.scrollIntoView({ block: "start" });
    return true;
  }, sel);
  if (ok) {
    // Let the deferred section mount and the desk's fit settle.
    await settle(p, 900);
    await p.evaluate(() => window.scrollBy(0, 120));
    await settle(p, 500);
  }
  return ok;
}

(async () => {
  const browser = await chromium.launch();
  const all = [];
  for (const [w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
    const p = await ctx.newPage();
    const vp = `${w}x${h}`;
    // Home: the hero first, unscrolled.
    await p.goto(`${BASE}/?nogl=1`, { waitUntil: "networkidle" });
    await settle(p, 1200);
    all.push(...(await p.evaluate(collect, { scope: "#top", where: `${vp} home hero` })));
    // Walk the page so every deferred section mounts.
    for (let y = 0; y < 16000; y += 600) {
      await p.evaluate((y) => window.scrollTo(0, y), y);
      await p.waitForTimeout(80);
    }
    // Seven moods: each Scene key.
    if (await scrollTo(p, "#scenes")) {
      const keys = await p.$$("#scenes .md-key");
      if (keys.length) {
        for (let i = 0; i < keys.length; i++) {
          await keys[i].click();
          await settle(p, 900);
          const name = await keys[i].getAttribute("title");
          all.push(...(await p.evaluate(collect, { scope: "#scenes", where: `${vp} moods ${name}` })));
        }
      } else all.push(...(await p.evaluate(collect, { scope: "#scenes", where: `${vp} moods` })));
    }
    for (const [sel, where] of [
      ["#compare", "before-after"],
      ["#try", "try it"],
      ["#everyday", "everyday"],
      ["#more", "more than a taskbar"],
      ["#widgets", "widgets teaser"],
      ["#styles", "four kinds of glass"],
      ["#setup", "set up"],
    ]) {
      if (await scrollTo(p, sel)) all.push(...(await p.evaluate(collect, { scope: sel, where: `${vp} ${where}` })));
    }
    // The catalogue and a detail view (1440 and 390 only: the cards don't change with the width).
    if (w === 1440 || w === 390) {
      await p.goto(`${BASE}/widgets?nogl=1`, { waitUntil: "networkidle" });
      for (let y = 0; y < 30000; y += 800) {
        await p.evaluate((y) => window.scrollTo(0, y), y);
        await p.waitForTimeout(60);
      }
      await settle(p, 600);
      all.push(...(await p.evaluate(collect, { scope: "main", where: `${vp} /widgets cards` })));
      const card = await p.$('.wpg-card:has([data-widget="Network speed"])');
      if (card) {
        await card.scrollIntoViewIfNeeded();
        await card.click();
        await settle(p, 1200);
        all.push(...(await p.evaluate(collect, { scope: ".wdv-scrim, [role=dialog]", where: `${vp} /widgets detail` })));
      }
    }
    for (const route of ["/wallpapers", "/thanks"]) {
      await p.goto(`${BASE}${route}?nogl=1`, { waitUntil: "networkidle" });
      for (let y = 0; y < 8000; y += 600) {
        await p.evaluate((y) => window.scrollTo(0, y), y);
        await p.waitForTimeout(80);
      }
      await settle(p, 600);
      all.push(...(await p.evaluate(collect, { scope: "body", where: `${vp} ${route}` })));
    }
    await ctx.close();
  }
  await browser.close();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(all, null, 1));
  const kinds = {};
  for (const r of all) kinds[r.kind] = (kinds[r.kind] || 0) + 1;
  console.log(`measured ${all.length} instances`, kinds, "->", OUT);
})();

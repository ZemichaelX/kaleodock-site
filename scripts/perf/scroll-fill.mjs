#!/usr/bin/env node
/**
 * Scroll fill (#40 follow-up): does a fast scroll on a slow PC ever reach an empty screen?
 *
 *   node scripts/perf/scroll-fill.mjs <base> [cpu rates, e.g. 4,6] [runs] [sizes, e.g. 1440x900,390x844] [wheel|pagedown|jump]
 *
 * Scrolls the home page from top to bottom with the CPU slowed (a fast mouse wheel, Page Down
 * every 30 ms, or scrollbar-like jumps of 1.5 screens). Every frame it samples an 8 x 10 grid of
 * the screen (under the menu, above the dock): is something painted there (text, an image, a
 * canvas or svg, a background image or colour)? It compares that with the same scroll position
 * once everything has loaded, unthrottled, and reports the longest stretch where the screen
 * shows less than 60% of it. The goal: none longer than 100 ms. SHOW=1 lists the frames.
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] || "http://localhost:3000", rates = (process.argv[3] || "4,6").split(",").map(Number), runs = +(process.argv[4] || 1);
const sizes = (process.argv[5] || "1440x900,390x844").split(",").map((s) => s.split("x").map(Number));
const mode = process.argv[6] || "wheel";
const COVER = () => {
  const vw = innerWidth, vh = innerHeight, top = 80, bot = vh - 100, cols = 8, rows = 10;
  const paper = getComputedStyle(document.body).backgroundColor;
  let hit = 0, n = 0;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = ((i + 0.5) / cols) * vw, y = top + ((j + 0.5) / rows) * (bot - top);
    n++;
    for (const e of document.elementsFromPoint(x, y)) {
      const cs = getComputedStyle(e);
      if (cs.position === "fixed" || e.closest(".topnav-wrap, .site-dock, [data-site-dock]")) continue;
      if (e === document.body || e === document.documentElement || e.tagName === "MAIN") break;
      if (/^(IMG|CANVAS|SVG|VIDEO|PICTURE|svg)$/.test(e.tagName) || e instanceof SVGElement) { hit++; break; }
      if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) { hit++; break; }
      if (cs.backgroundImage !== "none") { hit++; break; }
      const bg = cs.backgroundColor;
      if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" && bg !== paper) { hit++; break; }
    }
  }
  return hit / n;
};
const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
for (const [w, h] of sizes) {
  // Reference: everything loaded, no throttling, every 150px.
  const rctx = await browser.newContext({ viewport: { width: w, height: h } });
  const rp = await rctx.newPage();
  await rp.goto(base + "/"); await rp.waitForTimeout(1500);
  await rp.mouse.move(w / 2, h / 2); await rp.mouse.wheel(0, 10);
  await rp.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
  await rp.waitForTimeout(2000);
  const H = await rp.evaluate(() => document.documentElement.scrollHeight);
  const ref = new Map();
  for (let y = 0; y < H; y += 150) {
    await rp.evaluate((y) => { window.__lenis?.stop?.(); scrollTo(0, y); }, y);
    await rp.waitForTimeout(220);
    ref.set(y, await rp.evaluate(COVER));
  }
  await rctx.close();
  for (const rate of rates) for (let r = 0; r < runs; r++) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(base + "/"); await page.waitForTimeout(2500);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    await page.evaluate((src) => {
      const cover = eval(`(${src})`);
      window.__f = []; window.__stop = false; const t0 = performance.now();
      const tick = () => { const c = cover(); const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2); const def = [...document.querySelectorAll("[data-deferred]")].filter((e) => { const b = e.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; }).map((e) => e.dataset.deferred).join(","); window.__f.push({ t: performance.now() - t0, y: Math.round(scrollY), c, def, mid: mid ? `${mid.tagName.toLowerCase()}.${String(mid.className).split(" ").slice(0, 2).join(".")}#${mid.closest("section")?.id || ""}` : "" }); if (!window.__stop) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, COVER.toString());
    await page.mouse.move(w / 2, h / 2);
    for (let i = 0; i < 400; i++) {
      if (mode === "wheel") await page.mouse.wheel(0, 500);
      else if (mode === "pagedown") await page.keyboard.press("PageDown");
      else await page.evaluate(() => window.scrollBy(0, innerHeight * 1.5)); // a scrollbar drag: jumps
      await page.waitForTimeout(mode === "jump" ? 60 : 30);
      if (i % 5 === 4 && (await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4))) break;
    }
    await page.waitForTimeout(1200);
    const f = await page.evaluate(() => { window.__stop = true; return window.__f; });
    const refAt = (y) => ref.get(Math.min(H - (H % 150), Math.round(y / 150) * 150)) ?? 0;
    let worst = { ms: 0, y: 0, c: 0, r: 0 }, start = null;
    for (const x of f) {
      const rr = refAt(x.y);
      const empty = rr > 0.2 && x.c < rr * 0.6;
      if (empty && process.env.SHOW) console.log(`   ${Math.round(x.t)}ms y=${x.y} c=${x.c.toFixed(2)} ref=${rr.toFixed(2)} deferred=[${x.def}] mid=${x.mid}`);
      if (empty) { if (start === null) start = x; const d = x.t - start.t; if (d > worst.ms) worst = { ms: Math.round(d), y: start.y, c: +x.c.toFixed(2), r: +rr.toFixed(2) }; }
      else start = null;
    }
    console.log(`${mode} ${rate}x ${w}x${h}: ${f.length} frames, reached y=${Math.max(...f.map((x) => x.y))} of ${H}; longest stretch under 60% of settled: ${worst.ms} ms${worst.ms ? ` from y=${worst.y} (painted ${worst.c} vs ${worst.r})` : ""}`);
    await ctx.close();
  }
}
await browser.close();

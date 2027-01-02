/**
 * Cross-browser check (overnight round, owner): the main flows in Chromium, Firefox and
 * WebKit (Playwright's builds), at 1440 and 390. Fails on what breaks a visitor:
 *
 * - a script error on the page (pageerror);
 * - a flow that doesn't work: a hero Scene key that doesn't switch the Scene, the /widgets
 *   At launch filter leaving coming-soon tiles, a widget's detail that doesn't open or close on
 *   Escape, the phone menu that doesn't open, or on a phone held sideways one whose last entry
 *   can't be reached or that lets Tab out to the page behind (KD-293);
 * - sideways scroll at 390;
 * - glass with no fallback: a surface Chromium blurs, but this engine doesn't (no
 *   backdrop-filter), must have a fill of at least 60% opacity there, so its text still reads.
 *
 * Reported, not failed: each engine's glass mode (WebGL or CSS), and where a key element's box
 * (the h1, the nav, the dock, the first desk) differs from Chromium's by more than 8 px. Small
 * JPEG screenshots go into the log between @@SHOT lines (decode with --decode=<log>).
 *
 *   node scripts/cross-browser/run.mjs --serve[=port] | --base=http://localhost:3000 [--engines=firefox,webkit]
 *   node scripts/cross-browser/run.mjs --decode=job.log --out=dir
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const flag = (k) => {
  const a = args.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes("=") ? a.slice(a.indexOf("=") + 1) : true;
};

if (typeof flag("decode") === "string") {
  const out = typeof flag("out") === "string" ? flag("out") : "cross-browser-shots";
  mkdirSync(out, { recursive: true });
  let n = 0;
  for (const m of readFileSync(flag("decode"), "utf8").matchAll(/@@SHOT (\S+) ([A-Za-z0-9+/=]+)/g)) {
    writeFileSync(join(out, `${m[1]}.jpg`), Buffer.from(m[2], "base64"));
    n++;
  }
  console.log(`${n} screenshots in ${out}`);
  process.exit(0);
}

const pw = require("playwright");
let sharp = null;
try {
  sharp = require("sharp");
} catch {}

let server = null;
async function serve(port) {
  const { spawn } = await import("node:child_process");
  server = spawn("npx", ["next", "start", "-p", String(port)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], detached: true });
  const b = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(b + "/robots.txt")).ok) return b;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("cross-browser: next start did not answer");
}
let base = typeof flag("base") === "string" ? flag("base") : null;
if (flag("serve")) base = await serve(typeof flag("serve") === "string" ? flag("serve") : 3424);

const ENGINES = ["chromium", ...(typeof flag("engines") === "string" ? flag("engines").split(",") : ["firefox", "webkit"]).filter((e) => e && e !== "none" && e !== "chromium")];
const SIZES = [
  { id: "1440", w: 1440, h: 900 },
  { id: "390", w: 390, h: 844, mobile: true },
];
const fails = [];
const notes = [];
const boxes = {}; // key -> engine -> box
const glassSeen = {}; // engine|page -> glass surfaces
const fail = (eng, where, msg) => fails.push(`${eng} ${where}: ${msg}`);
const note = (eng, where, msg) => notes.push(`${eng} ${where}: ${msg}`);

async function shot(page, name) {
  const buf = await page.screenshot({ type: "jpeg", quality: 70 });
  const small = sharp ? await sharp(buf).resize({ width: 480 }).jpeg({ quality: 45 }).toBuffer() : buf;
  console.log(`@@SHOT ${name} ${small.toString("base64")}`);
}

const PROBE = () => {
  const box = (sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return r.width ? [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)] : null;
  };
  // Glass surfaces: blur kept, or a fill that reads without it.
  const glass = [];
  // Every surface the glass recipe styles (globals.css): the nav, docks, cards, panels and the phone menu.
  for (const e of document.querySelectorAll(".topnav, .kdock, .kdock-glass, .glass, .gc-surface, .gc-raised, .kg, .md-glass, .site-pill, .hk-keys, .edit-tray, .wpk-panel, .menu-sheet, .dock-tip, .back-to-top, .kwidget, .lw-glass, .hero-card, .wpg-bar, .isl")) {
    const cs = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    if (!r.width || cs.visibility === "hidden" || cs.display === "none") continue;
    const blur = (cs.backdropFilter && cs.backdropFilter !== "none") || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== "none");
    const m = cs.backgroundColor.match(/[\d.]+/g) || [];
    const alpha = m.length > 3 ? +m[3] : m.length ? 1 : 0;
    glass.push({ cls: e.className.toString().split(" ").slice(0, 2).join("."), blur: !!blur, alpha, img: cs.backgroundImage !== "none" });
  }
  return {
    glassMode: document.documentElement.dataset.glass || "none",
    overflow: document.documentElement.scrollWidth - innerWidth,
    boxes: { h1: box("h1"), nav: box(".topnav"), dock: box("#top .kdock, #top [role=toolbar][aria-label=Dock]"), desk: box(".wpg-section .wpg-desk") },
    glass,
  };
};

/**
 * Can this engine, as CI runs it (headless, software rendering), draw backdrop-filter at all?
 * Black and off-white 2 px stripes under a 10 px backdrop blur: drawn, the box is an even grey
 * (spread near 0); not drawn, the stripes show (spread near 120). Three boxes: on the page, in
 * a fixed z-indexed header (as the site nav and its phone menu are), and in that header inside
 * an isolated wrapper (as .experience is). Returns the spread of each, or null without sharp.
 */
async function blurCanary(ctx) {
  if (!sharp) return null;
  const page = await ctx.newPage();
  await page.setContent(`<!doctype html><style>
    body{margin:0;background:repeating-linear-gradient(90deg,#111 0 2px,#f4f2ee 2px 4px)}
    .b{position:absolute;width:120px;height:80px;background:rgb(244 242 238/.1);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
    header{position:fixed;inset:0 0 auto 0;height:300px;z-index:55}
    .iso{isolation:isolate;position:relative;height:600px}
  </style><div class="iso"><div class="b" style="left:20px;top:200px"></div>
    <header><div class="b" style="left:180px;top:20px"></div></header></div>
    <header style="top:400px"><div class="b" style="left:20px;top:20px"></div></header>`);
  await page.waitForTimeout(300);
  const spread = async (x, y) => {
    const buf = await page.screenshot({ clip: { x: x + 20, y: y + 20, width: 80, height: 40 }, type: "png" });
    const st = await sharp(buf).greyscale().stats();
    return Math.round(st.channels[0].stdev);
  };
  const out = { page: await spread(20, 200), header: await spread(180, 20), isolatedHeader: await spread(20, 420) };
  await page.close();
  return out;
}

/** How much of what's behind the open menu shows through it: the spread of grey levels in a band of the sheet with no links. */
async function sheetSpread(page) {
  if (!sharp) return null;
  const r = await page.evaluate(() => {
    const e = document.querySelector(".menu-sheet");
    const a = e && e.querySelectorAll(".menu-link");
    if (!e || !a || a.length < 2) return null;
    const s = e.getBoundingClientRect(), l0 = a[0].getBoundingClientRect(), l1 = a[1].getBoundingClientRect();
    // The gap between the first two links, from the sheet's left padding to its right edge.
    return { x: s.left + 8, y: l0.bottom + 1, width: s.width - 16, height: Math.max(2, l1.top - l0.bottom - 2) };
  });
  if (!r) return null;
  const buf = await page.screenshot({ clip: r, type: "png" });
  const st = await sharp(buf).greyscale().stats();
  return Math.round(st.channels[0].stdev);
}

const browsers = {};
const canaries = {};
try {
  for (const eng of ENGINES) {
    browsers[eng] = await pw[eng].launch();
    {
      const ctx = await browsers[eng].newContext({ viewport: { width: 400, height: 700 } });
      canaries[eng] = await blurCanary(ctx).catch((e) => ({ error: String(e.message).slice(0, 120) }));
      await ctx.close();
      notes.push(`${eng}: backdrop-filter canary (spread of grey under a 10 px blur; under 20 means it blurs) ${JSON.stringify(canaries[eng])}`);
    }
    for (const s of SIZES) {
      const ctx = await browsers[eng].newContext({ viewport: { width: s.w, height: s.h }, ...(s.mobile && eng !== "firefox" ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
      const errors = [];
      const open = async (route) => {
        const p = await ctx.newPage();
        p.on("pageerror", (e) => errors.push(`${route}: ${String(e.message).split("\n")[0].slice(0, 160)}`));
        await p.goto(base + route, { waitUntil: "load", timeout: 90_000 });
        await p.waitForTimeout(2500);
        return p;
      };
      const at = (route) => `${route} at ${s.id}`;
      const record = async (p, route) => {
        const r = await p.evaluate(PROBE);
        if (s.id === "390" && r.overflow > 1) fail(eng, at(route), `scrolls sideways by ${r.overflow} px`);
        glassSeen[`${eng}|${at(route)}`] = r.glass;
        notes.push(`${eng} ${at(route)}: glass ${r.glassMode}, ${r.glass.filter((g) => g.blur).length}/${r.glass.length} surfaces blurred`);
        for (const [k, b] of Object.entries(r.boxes)) if (b) ((boxes[`${at(route)} ${k}`] ??= {})[eng] = b);
      };

      // Home: the hero and a Scene switch.
      try {
        const p = await open("/");
        await record(p, "/");
        await shot(p, `${eng}-${s.id}-home`);
        const keys = await p.$$("#top .hc-seg-key");
        if (keys.length > 3 && (await keys[3].isVisible())) {
          await keys[3].scrollIntoViewIfNeeded();
          await keys[3].click({ timeout: 8000 });
          await p.waitForTimeout(1500);
          const pressed = await keys[3].getAttribute("aria-pressed");
          if (pressed !== "true") fail(eng, at("/"), "a Scene key didn't switch the Scene");
          await shot(p, `${eng}-${s.id}-home-scene`);
        } else if (s.id === "1440") fail(eng, at("/"), "no Scene keys in the hero");
        else notes.push(`${eng} ${at("/")}: the hero's Scene keys aren't shown at this size`);
        // A section further down: the Seven moods.
        await p.evaluate(() => document.getElementById("moods")?.scrollIntoView());
        await p.waitForTimeout(1500);
        await shot(p, `${eng}-${s.id}-moods`);
        if (s.mobile) {
          const menu = p.locator(".topnav-menu");
          if (await menu.isVisible().catch(() => false)) {
            await menu.click();
            await p.waitForTimeout(1500);
            if ((await menu.getAttribute("aria-expanded")) !== "true" && (await menu.getAttribute("aria-label")) !== "Close the menu") fail(eng, at("/"), "the menu button didn't open the menu");
            // The open sheet must hide what's behind it: a blur, or a fill that reads alone, at full opacity.
            const sheet = await p.evaluate(() => {
              const e = document.querySelector(".menu-sheet");
              if (!e) return null;
              const cs = getComputedStyle(e);
              const m = cs.backgroundColor.match(/[\d.]+/g) || [];
              let o = 1;
              for (let a = e; a; a = a.parentElement) o *= +getComputedStyle(a).opacity;
              return { bg: cs.backgroundColor, alpha: m.length > 3 ? +m[3] : m.length ? 1 : 0, blur: cs.backdropFilter || cs.webkitBackdropFilter || "none", opacity: Math.round(o * 100) / 100 };
            });
            if (sheet) sheet.spread = await sheetSpread(p);
            notes.push(`${eng} ${at("/")}: open menu sheet ${JSON.stringify(sheet)}`);
            if (sheet && (sheet.opacity < 0.95 || (sheet.blur === "none" && sheet.alpha < 0.8))) fail(eng, at("/"), `the open menu shows the page through it (opacity ${sheet.opacity}, fill ${sheet.bg}, blur ${sheet.blur})`);
            await shot(p, `${eng}-${s.id}-menu`);
            // KD-293: the phone held sideways. The sheet ends on the screen, its last entry can be
            // scrolled to, and Tab goes from there to the menu's own button, not to the page behind.
            await p.setViewportSize({ width: 667, height: 375 });
            await p.waitForTimeout(600);
            const low = await p.evaluate(() => {
              const e = document.querySelector(".menu-sheet");
              const last = e && [...e.querySelectorAll("a[href], button")].filter((x) => x.getClientRects().length).pop();
              if (!last) return null;
              const box = last.closest(".menu-scroll");
              if (box) box.scrollTop = box.scrollHeight;
              const r = last.getBoundingClientRect();
              last.focus();
              return { sheet: Math.round(e.getBoundingClientRect().bottom), last: last.textContent.trim(), bottom: Math.round(r.bottom), screen: innerHeight };
            });
            await p.keyboard.press("Tab");
            const next = await p.evaluate(() => document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent?.trim().slice(0, 40) || "nothing");
            notes.push(`${eng} home sideways at 667x375: menu ${JSON.stringify(low)}, Tab after the last entry: ${next}`);
            if (!low) fail(eng, "/ at 667x375", "the menu closed when the phone was turned");
            else {
              if (low.sheet > low.screen || low.bottom > low.screen) fail(eng, "/ at 667x375", `the menu runs off the screen: its last entry (${low.last}) ends at ${low.bottom} of ${low.screen} px`);
              if (next !== "Close the menu") fail(eng, "/ at 667x375", `Tab after the menu's last entry left the menu (${next})`);
            }
            await shot(p, `${eng}-${s.id}-menu-sideways`);
          }
        }
        await p.close();
      } catch (e) {
        fail(eng, at("/"), `the flow broke: ${String(e.message).split("\n")[0].slice(0, 160)}`);
      }

      // /widgets: the At launch filter and a widget's detail.
      try {
        const p = await open("/widgets");
        await record(p, "/widgets");
        await p.getByRole("radiogroup", { name: "Launch status" }).getByRole("radio", { name: /^(At launch|In the app)/ }).click();
        await p.waitForTimeout(1200);
        const soon = await p.$$eval("#desk-builders [data-soon], #desk-builders .wpg-card", (els) => els.filter((e) => e.matches("[data-soon]") || e.querySelector("[data-soon]") || /coming soon/i.test(e.getAttribute("aria-label") || e.textContent)).length);
        if (soon) fail(eng, at("/widgets"), `At launch still shows ${soon} coming-soon tiles on the first desk`);
        await shot(p, `${eng}-${s.id}-widgets`);
        const card = p.locator("button.wpg-card").first();
        await card.click();
        await p.waitForTimeout(900);
        const dlg = p.locator('[role="dialog"]').first();
        if (!(await dlg.isVisible().catch(() => false))) fail(eng, at("/widgets"), "a widget's detail didn't open");
        else {
          await shot(p, `${eng}-${s.id}-widget-detail`);
          // Round 2F: when Escape fails, say why. A listener before the page's (capture) and one after
          // it (bubble, added last) show whether the key arrived and whether the detail's handler took it.
          await p.evaluate(() => {
            const w = window;
            w.__esc = [];
            document.addEventListener("keydown", (e) => e.key === "Escape" && w.__esc.push(`in (focus: ${document.activeElement?.tagName.toLowerCase()}.${String(document.activeElement?.className || "").split(" ")[0]})`), true);
            document.addEventListener("keydown", (e) => e.key === "Escape" && w.__esc.push(e.defaultPrevented ? "handled" : "not handled"));
          });
          // Round 2F: wait for the detail to be gone (up to 3 s) and say how long it took; on a slow
          // runner WebKit's close can take longer than its 160 ms fade. Still there after 3 s fails.
          const t0 = Date.now();
          await p.keyboard.press("Escape");
          const gone = await p.waitForFunction(() => !document.querySelector(".wdv-scrim"), null, { timeout: 3000, polling: 50 }).then(() => true, () => false);
          const ms = Date.now() - t0;
          if (gone) note(eng, at("/widgets"), `Escape closed a widget's detail in ${ms} ms`);
          else {
            const why = await p.evaluate(() => window.__esc.join(", ") || "never arrived");
            const left = await p.evaluate(() => { const d = document.querySelector(".wdv-scrim"); return d ? `still in the page, opacity ${getComputedStyle(d).opacity}, pointer events ${getComputedStyle(d).pointerEvents}` : "gone"; });
            fail(eng, at("/widgets"), `Escape didn't close a widget's detail in 3 s (key: ${why}; ${left})`);
          }
        }
        await p.close();
      } catch (e) {
        fail(eng, at("/widgets"), `the flow broke: ${String(e.message).split("\n")[0].slice(0, 160)}`);
      }

      // The rest of the way in: pricing, download, a guide, wallpapers.
      for (const route of ["/pricing", "/download", "/docs/install", "/wallpapers"]) {
        try {
          const p = await open(route);
          await record(p, route);
          await shot(p, `${eng}-${s.id}-${route.replace(/\//g, "_").slice(1)}`);
          await p.close();
        } catch (e) {
          fail(eng, at(route), `didn't load: ${String(e.message).split("\n")[0].slice(0, 160)}`);
        }
      }
      for (const e of new Set(errors)) fail(eng, s.id, `script error: ${e}`);
      await ctx.close();
      console.log(`${eng} at ${s.id}: done`);
    }
  }
} finally {
  for (const b of Object.values(browsers)) await b.close().catch(() => {});
  try {
    if (server) process.kill(-server.pid, "SIGTERM");
  } catch {}
}

// Glass against Chromium's: a surface Chromium blurs and this engine doesn't needs a fill that reads alone.
for (const [k, list] of Object.entries(glassSeen)) {
  const [eng, page] = k.split("|");
  if (eng === "chromium") continue;
  const ref = glassSeen[`chromium|${page}`] || [];
  list.forEach((g, i) => {
    const c = ref.find((x, j) => x.cls === g.cls && j >= i - 2 && j <= i + 2) || ref.find((x) => x.cls === g.cls);
    if (c && c.blur && !g.blur && !g.img && g.alpha < 0.6) fail(eng, page, `.${g.cls} loses its blur here and has a ${Math.round(g.alpha * 100)}% fill: its text has nothing behind it`);
  });
}
// Boxes against Chromium's.
for (const [k, byEng] of Object.entries(boxes)) {
  const c = byEng.chromium;
  if (!c) continue;
  for (const [eng, b] of Object.entries(byEng)) {
    if (eng === "chromium") continue;
    const d = b.map((v, i) => v - c[i]);
    if (d.some((x) => Math.abs(x) > 8)) notes.push(`${eng} ${k}: [x, y, w, h] ${JSON.stringify(b)} against Chromium ${JSON.stringify(c)}`);
  }
}
const line = `Cross-browser (${ENGINES.join(", ")} at 1440 and 390): ${fails.length} problem${fails.length === 1 ? "" : "s"}.`;
console.log("\n" + line);
for (const f of fails) console.log(`  ${f}`);
console.log("Notes:");
for (const n of notes) console.log(`  ${n}`);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, [`## Cross-browser`, line, ...fails.map((f) => `- ${f}`), "", "Notes:", ...notes.map((n) => `- ${n}`)].join("\n") + "\n", { flag: "a" });
process.exit(fails.length ? 1 : 0);

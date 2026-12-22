/**
 * Cross-browser check (overnight round, owner): the main flows in Chromium, Firefox and
 * WebKit (Playwright's builds), at 1440 and 390. Fails on what breaks a visitor:
 *
 * - a script error on the page (pageerror);
 * - a flow that doesn't work: a hero Scene key that doesn't switch the Scene, the /widgets
 *   At launch filter leaving coming-soon tiles, a widget's detail that doesn't open or close on
 *   Escape, the phone menu that doesn't open;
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

const browsers = {};
try {
  for (const eng of ENGINES) {
    browsers[eng] = await pw[eng].launch();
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
            notes.push(`${eng} ${at("/")}: open menu sheet ${JSON.stringify(sheet)}`);
            if (sheet && (sheet.opacity < 0.95 || (sheet.blur === "none" && sheet.alpha < 0.8))) fail(eng, at("/"), `the open menu shows the page through it (opacity ${sheet.opacity}, fill ${sheet.bg}, blur ${sheet.blur})`);
            await shot(p, `${eng}-${s.id}-menu`);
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
        await p.getByRole("radiogroup", { name: "Launch status" }).getByRole("radio", { name: /^At launch/ }).click();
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
          await p.keyboard.press("Escape");
          await p.waitForTimeout(700);
          if (await dlg.isVisible().catch(() => false)) fail(eng, at("/widgets"), "Escape didn't close a widget's detail");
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

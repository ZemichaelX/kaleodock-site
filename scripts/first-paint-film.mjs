#!/usr/bin/env node
/**
 * First paint film (owner, 24 Dec): "the first painted frame already is what the visitor chose;
 * never another wallpaper first, not even for one frame."
 *
 * Every case is a hard reload of "/" (cache off) after a visit that saved a wallpaper pick (and,
 * where the case has one, a dock setup), watched from the first frame for 3 s:
 * - in the page, every animation frame from document start: which wallpaper the hero shows (the
 *   head script's pick, the default <picture>, a pick's layer, the glass canvas), the crossfade
 *   scrim, the ink (data-tone of the desk, dock and nav groups, the wall tone, veils) and the dock
 *   (its box, its look, whether it shows);
 * - the screen itself (a CDP screencast, every frame the compositor sends), kept as a film strip;
 * - every request: the default wallpaper may not be asked for when a pick opens the page.
 * Matrix: fast line and 1.6 Mbit/s with 4x CPU; dark and light system; no pick, Four petals, a
 * dark pick, a light pick, a painted pick, a removed pick, a pick from an older build; a saved dock
 * setup; 390, 1440 and 1920 wide. Fails when, after the first frame that shows the hero:
 * - the wallpaper is ever another than the expected one (its own page colour before it arrives,
 *   and the default's blurred placeholder for the default, are allowed), or two at once (a fade);
 * - the scrim is ever above 0;
 * - any ink value ever differs from its final value;
 * - the dock, once shown, changes box or look;
 * - with a pick, any file of the default wallpaper is requested.
 *
 *   node scripts/first-paint-film.mjs [--base=URL | --serve[=port]] [--only=case,case] [--lines=fast,slow]
 *     [--sizes=390x844,1440x900,1920x1080] [--schemes=dark,light] [--out=dir] [--strips]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`));
const val = (n) => arg(n)?.split("=").slice(1).join("=");

let server = null;
async function serve(port) {
  const { spawn } = await import("node:child_process");
  server = spawn("npx", ["next", "start", "-p", String(port)], { cwd: ROOT, stdio: "ignore", detached: true });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(base + "/robots.txt")).ok) return base;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("first-paint-film: next start did not answer in 60 s");
}

const LAUNCH = { args: ["--font-render-hinting=none", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] };
const FILM_MS = 3000;
const PICKS = "kaleo:wallpaper-picks:v1";
const BOOT = "kaleo:first-paint:v1";
// The ink's own version (src/lib/bootPick.ts), read from the source so the film can't drift from it.
const INK_VERSION = /export const INK_VERSION = "([^"]+)"/.exec(fs.readFileSync(new URL("../src/lib/bootPick.ts", import.meta.url), "utf8"))[1];
const DOCK = "kaleo-dock-setup-v1";

/** The cases: what is saved before the reload, and which wallpaper folder the hero must show. */
const CASES = [
  { name: "none", picks: null },
  { name: "four-petals", picks: { desktop: "desktop/four-petals" }, folder: "four-petals-light" },
  { name: "dark-pick", picks: { desktop: "game/neon-rain" }, folder: "game-neon-rain" },
  { name: "light-pick", picks: { desktop: "chill/golden-grass" }, folder: "chill-golden-grass" },
  { name: "painted-pick", picks: { desktop: "abstract/04" }, folder: "painted/abstract/04.webp" },
  // Follow-up (24 Dec, orchestrator): a painted pick whose record has no ink (not measured yet at this
  // size), and one whose ink is of the format before INK_VERSION: the pick from the first frame, every
  // hero surface on its guard (html[data-boot-guard]) until the picture is measured.
  { name: "painted-noink", picks: { desktop: "abstract/04" }, folder: "painted/abstract/04.webp", ink: "none" },
  { name: "painted-oldink", picks: { desktop: "abstract/04" }, folder: "painted/abstract/04.webp", ink: "old" },
  // Filmed on the visit right after these were saved (`direct`): the hero opens on the default and
  // keeps it; the pick (where it exists) waits for the next visit, which is "dark-pick".
  { name: "removed-pick", picks: { desktop: "desktop/no-longer-there" }, record: "old", direct: true },
  { name: "older-build", picks: { desktop: "game/neon-rain" }, record: "old", folder: "game-neon-rain", direct: true },
  { name: "no-record", picks: { desktop: "desktop/four-petals" }, folder: "four-petals-light", direct: true },
  // The "Windows classics" set came off the site (owner, 24 Dec): a visitor who had picked one (and
  // its record from the build before) lands on Four petals for their mode, with no missing file asked for.
  { name: "classics-pick", picks: { desktop: "classics/01", focus: "classics/02" }, record: "classics", direct: true },
  { name: "dock-setup", picks: { desktop: "game/neon-rain" }, folder: "game-neon-rain", dock: { layouts: {}, edge: "left", size: "L", shape: "pill", battery: "ring" } },
];

/** Folder (or painted file) a wallpaper URL belongs to. */
const folderOf = (u) => {
  if (!u) return null;
  const m = /\/wallpapers\/(?:[^?]*\/)?([^/?]+)\/[^/?]+(?:\?|$)/.exec(u) ?? /\/(painted\/[^?]+)/.exec(u);
  return m ? m[1] : u;
};

/* Runs in the page from document start: one record per animation frame. */
function filmScript(ms) {
  const film = [];
  window.__film = film;
  const t0 = performance.now();
  const loaded = (u) => {
    if (!u) return false;
    const abs = new URL(u, location.href).href;
    return performance.getEntriesByName(abs).some((e) => e.responseEnd > 0);
  };
  const urlOf = (bg) => /url\("?([^")]+)"?\)/.exec(bg || "")?.[1] ?? null;
  const vis = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") return false;
    let o = 1;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
    return o > 0.02 ? o : false;
  };
  const tick = () => {
    try {
      frame();
    } catch (e) {
      film.push({ t: Math.round(performance.now() - t0), desk: false, error: String(e) });
    }
    if (performance.now() - t0 < ms) requestAnimationFrame(tick);
    else window.__filmDone = true;
  };
  const frame = () => {
    const t = Math.round(performance.now() - t0);
    const h = document.documentElement;
    const desk = document.querySelector("#top .desktop");
    const rec = { t, desk: !!desk };
    if (desk) {
      // The wallpaper on top: the canvas (when drawn), else the topmost pick layer showing, else the first layer.
      const walls = [];
      const first = desk.querySelector(".wall-first");
      if (first) {
        if (h.hasAttribute("data-boot-pick")) {
          const u = urlOf(getComputedStyle(first).backgroundImage);
          walls.push(loaded(u) ? { w: u, o: 1 } : { w: `colour:${getComputedStyle(first).backgroundColor}`, o: 1 });
        } else {
          const img = first.querySelector("img");
          const pic = img && getComputedStyle(img.parentElement).display !== "none" ? img : null;
          walls.push(pic && pic.complete && pic.naturalWidth ? { w: pic.currentSrc, o: 1 } : { w: "placeholder", o: 1 });
        }
      }
      for (const l of desk.querySelectorAll(".hero-custom-wall")) {
        const o = Number(getComputedStyle(l).opacity);
        const u = urlOf(l.style.backgroundImage);
        if (o > 0.01 && loaded(u)) walls.push({ w: u, o });
      }
      const gl = desk.querySelector("canvas[data-drawn='1']");
      if (gl && vis(gl)) walls.push({ w: `gl:${gl.dataset.wall ?? "?"}`, o: 1 });
      rec.walls = walls;
      const x = desk.querySelector(".hero-xfade");
      rec.xfade = x ? Number(getComputedStyle(x).opacity) : 0;
      rec.ink = {
        desk: desk.dataset.tone,
        topVeil: desk.dataset.wallTopVeil,
        dock: document.querySelector('#top [data-tone-group="dock"]')?.dataset.tone,
        nav: document.querySelector('[data-tone-group="nav"]')?.dataset.tone,
        wallTone: h.dataset.wallTone ?? null,
        wallVeil: h.dataset.wallVeil ?? null,
        navMix: document.querySelector('[data-tone-group="nav"]')?.hasAttribute("data-tone-mix") ?? null,
      };
      rec.guard = h.hasAttribute("data-boot-guard");
      // The measured items (heroLegibility.ts): each element's own tone and its legibility fills.
      let i = 0;
      for (const el of desk.querySelectorAll("[data-tone]:not([data-tone-group]), [data-leg-card], [data-leg-widgets], [data-leg-tray], [data-leg-part]")) {
        const k = `${el.tagName.toLowerCase()}.${(el.getAttribute("class") || "").split(" ")[0]}#${i++}`;
        const d = el.dataset;
        rec.ink[k] = [d.tone ?? "", el.hasAttribute("data-tone-mix") ? "mix" : "", d.legCard ?? "", d.legWidgets ?? "", d.legTray ?? "", d.legPart ?? ""].join("/");
      }
      const dock = desk.querySelector(".kdock");
      const v = vis(dock);
      if (dock && v) {
        const r = dock.getBoundingClientRect();
        rec.dock = { box: [r.x, r.y, r.width, r.height].map(Math.round).join(","), look: [...dock.classList].filter((c) => /^is-/.test(c)).sort().join(" ") };
      }
    }
    film.push(rec);
  };
  requestAnimationFrame(tick);
}

async function runCase(browser, base, c, { line, scheme, size, outDir, strips }) {
  const [width, height] = size.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 1, isMobile: width < 768, hasTouch: width < 768 });
  const page = await ctx.newPage();
  const fails = [];
  // 1. What a visitor saved before (picks, dock, an older record), in place before the first
  // document runs (once: later loads keep what the site writes).
  await ctx.addInitScript(
    ([P, B, D, c]) => {
      if (sessionStorage.getItem("film-seeded")) return;
      sessionStorage.setItem("film-seeded", "1");
      localStorage.clear();
      if (c.picks) localStorage.setItem(P, JSON.stringify(c.picks));
      if (c.dock) localStorage.setItem(D, JSON.stringify(c.dock));
      if (c.record === "classics") localStorage.setItem(B, JSON.stringify({ v: "before-classics-went", id: "classics/01", src: "/painted/classics/01.webp", tone: "light", veil: "near", topTone: "dark", topVeil: "near", page: "#3D79D8" }));
      if (c.record === "old") localStorage.setItem(B, JSON.stringify({ v: "older-build", id: c.picks.desktop, src: "/wallpapers/gone/hero-1440-2880.avif", tone: "dark", veil: "near", topTone: "dark", topVeil: "near", page: "#000000" }));
    },
    [PICKS, BOOT, DOCK, c],
  );
  // 2. The visits after: the first writes the first-paint record of a pick saved without one (and
  // keeps the default on screen), the second shows the pick and keeps the nav's measured patch over
  // it (a pick made on the site has both at once). A `direct` case films the first itself.
  if (!c.direct) {
    await page.goto(base + "/", { waitUntil: "load" });
    await page.waitForTimeout(1000);
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(1500);
    // A painted pick: wait until the second visit has measured the picture and saved this
    // viewport's ink (on a slow runner that came after the 1.5 s at 1440 and 1920, so the filmed
    // visit opened without ink, or the edit below was written over by the late measuring).
    if (c.folder?.startsWith("painted/"))
      await page
        .waitForFunction(([B, vp, iv]) => { const r = JSON.parse(localStorage.getItem(B) || "null"); return !!r?.ink?.[vp] && r.iv === iv; }, [BOOT, `${width}x${height}`, INK_VERSION], { timeout: 30000, polling: 100 })
        .catch(() => fails.push("the second visit never saved this viewport's ink (30 s)"));
  }
  // The record's ink taken away (none) or put back in the format before INK_VERSION (old: no `iv`),
  // from a page without the hero, so nothing of the visit before writes the ink back after it.
  if (c.ink) await page.goto(base + "/robots.txt", { waitUntil: "load" });
  if (c.ink)
    await page.evaluate(
      ([B, how]) => {
        const r = JSON.parse(localStorage.getItem(B) || "null");
        if (!r) return;
        if (how === "none") delete r.ink;
        delete r.iv;
        localStorage.setItem(B, JSON.stringify(r));
      },
      [BOOT, c.ink],
    );
  const stored = c.direct ? null : await page.evaluate(([B]) => JSON.parse(localStorage.getItem(B) || "null"), [BOOT]);
  // 3. The hard reload, filmed.
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (line === "slow") {
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  const requests = [];
  const missing = [];
  cdp.on("Network.requestWillBeSent", (e) => requests.push(e.request.url));
  cdp.on("Network.responseReceived", (e) => {
    if (e.response.status >= 400 && /\/(wallpapers|painted)\//.test(e.response.url)) missing.push(`${e.response.status} ${e.response.url.replace(base, "")}`);
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
  const frames = [];
  if (strips) {
    cdp.on("Page.screencastFrame", (f) => {
      frames.push({ ts: f.metadata.timestamp, data: f.data });
      cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 60, maxWidth: 480, maxHeight: 480, everyNthFrame: 1 });
  }
  await page.addInitScript(filmScript, FILM_MS);
  const nav0 = Date.now() / 1000;
  if (c.direct || c.ink) await page.goto(base + "/", { waitUntil: "commit" });
  else await page.reload({ waitUntil: "commit" });
  // The film's clock: frames stop only if the page stops painting (a 3 s film, 60 s at most).
  await page.waitForFunction(() => window.__filmDone, null, { timeout: 60000, polling: 250 }).catch(async (e) => {
    const n = await page.evaluate(() => [window.__film?.length, window.__film?.at(-1)?.t, document.readyState, document.visibilityState]).catch(() => "?");
    throw new Error(`film stopped (${JSON.stringify(n)}): ${e.message.split("\n")[0]}`);
  });
  const film = await page.evaluate(() => window.__film);
  if (strips) await cdp.send("Page.stopScreencast").catch(() => {});
  const bootV = await page.evaluate(() => window.__kdBootV);
  // A pick opened on the default guard: when did the measuring take it off? Past the 3 s film on a
  // slow runner at 1440 and 1920 (CI on 71e230e), so it is waited for, up to 20 s, and noted.
  let guardOffAt = null;
  if (c.ink && film.at(-1)?.guard)
    guardOffAt = await page
      .waitForFunction(() => !document.documentElement.hasAttribute("data-boot-guard") && Math.round(performance.now()), null, { timeout: 20000, polling: 50 })
      .then((h) => h.jsonValue(), () => null);
  // After the film: the visit's own writes, once it has hydrated (well after 3 s on the slow line).
  if (c.direct && c.folder) await page.waitForFunction(([B, id]) => JSON.parse(localStorage.getItem(B) || "null")?.id === id && JSON.parse(localStorage.getItem(B)).v === window.__kdBootV, [BOOT, c.picks.desktop], { timeout: 60000, polling: 250 }).catch(() => {});
  const after = await page.evaluate(([B]) => JSON.parse(localStorage.getItem(B) || "null"), [BOOT]);
  await ctx.close();

  // What the hero must show.
  const own = scheme === "dark" ? "four-petals-dark" : "four-petals-light";
  const pickId = c.picks?.desktop;
  const exists = !!c.folder;
  // A pick is on from the first frame when its record is this build's; one equal to the
  // Scene's own (Four petals in light mode) is no pick.
  const pickOwn = pickId === "desktop/four-petals" && scheme === "light";
  const booted = exists && !c.direct && !pickOwn;
  const expect = booted ? c.folder : own;
  // A pick saved without a record (or for older data) gets one on this visit: the next opens on it.
  if (c.direct && exists && !pickOwn && !(after?.id === pickId && after.v === bootV)) fails.push(`the pick's first-paint record was not written for the next visit (${JSON.stringify(after)?.slice(0, 80)})`);
  if (booted && (!stored || stored.v !== bootV)) fails.push(`no first-paint record saved (${JSON.stringify(stored)?.slice(0, 80)})`);
  const page_ = booted ? stored?.page : null;

  for (const f of film.filter((x) => x.error)) fails.push(`${f.t} ms: film error ${f.error}`);
  for (const m of missing) fails.push(`a wallpaper file that is not there was asked for: ${m}`);
  for (const e of errors) fails.push(`page error: ${e}`);
  const shown = film.filter((f) => f.desk);
  if (!shown.length) fails.push("the hero never appeared in 3 s");
  const last = shown.at(-1);
  const seen = new Set();
  for (const f of shown) {
    const top = f.walls.filter((w) => w.o > 0.01);
    const glId = (k) => (k === "desktop" ? own : k.startsWith("custom:") ? folderOf(k.slice(7)) : `scene:${k}`);
    const ids = [...new Set(top.map((w) => (w.w.startsWith("gl:") ? `gl:${glId(w.w.slice(3))}` : folderOf(w.w))))];
    const tag = ids.join(" + ");
    seen.add(tag);
    const ok = (id) => id === expect || id === `gl:${expect}` || (booted && id.startsWith("colour:")) || (!booted && id === "placeholder");
    const partial = f.walls.some((w) => w.o > 0.01 && w.o < 0.99);
    if (!ids.every(ok)) fails.push(`${f.t} ms: shows ${tag}, expected ${expect}`);
    else if (partial) fails.push(`${f.t} ms: a wallpaper fading (${f.walls.map((w) => `${folderOf(w.w)}@${w.o.toFixed(2)}`).join(", ")})`);
    if (f.xfade > 0.001) fails.push(`${f.t} ms: crossfade scrim at ${f.xfade.toFixed(2)}`);
    // A frame on the default guard (a pick with no ink yet) has no measured ink to compare.
    if (!f.guard) for (const k of Object.keys(last.ink)) if (f.ink[k] !== undefined && f.ink[k] !== last.ink[k]) fails.push(`${f.t} ms: ink ${k} ${f.ink[k]}, later ${last.ink[k]}`);
  }
  // No ink in the record: the guard from the first frame, and off by the film's end on the fast line.
  if (c.ink && shown.length) {
    if (!shown[0].guard) fails.push(`${shown[0].t} ms: the first frame has no guard (the record has no ink of this format)`);
    let off = false;
    for (const f of shown) {
      if (!f.guard) off = true;
      else if (off) fails.push(`${f.t} ms: the guard came back after it was off`);
    }
    if (last.guard && guardOffAt === null) fails.push("the guard was still on 20 s after the load: the picture was never measured");
  }
  if (!c.ink && shown.some((f) => f.guard)) fails.push(`${shown.find((f) => f.guard).t} ms: the default guard on a pick whose ink is in the record`);
  if (booted && page_) {
    const colours = [...seen].filter((s) => s.startsWith("colour:"));
    if (colours.length > 1) fails.push(`more than one page colour before the pick: ${colours.join(", ")}`);
  }
  const docked = shown.filter((f) => f.dock);
  for (const f of docked) if (f.dock.box !== docked.at(-1).dock.box || f.dock.look !== docked.at(-1).dock.look) fails.push(`${f.t} ms: dock ${f.dock.box} ${f.dock.look}, later ${docked.at(-1).dock.box} ${docked.at(-1).dock.look}`);
  if (booted) {
    const def = requests.filter((u) => /\/four-petals-(light|dark)\/hero-/.test(u) && expect !== folderOf(u));
    if (def.length) fails.push(`requested the default wallpaper: ${def.map((u) => u.replace(base, "")).join(", ")}`);
  }
  const heroFiles = [...new Set(requests.filter((u) => /\/wallpapers\/.*\/hero-|\/painted\/(?!hero\/)/.test(u)).map((u) => u.replace(base, "")))];

  // A film strip: the frames of the first 3 s (one per changed screen), with their times.
  let strip = null;
  if (strips && frames.length) {
    const sharp = require("sharp");
    const t0 = frames[0].ts;
    const picked = frames.filter((f) => f.ts - nav0 < FILM_MS / 1000 + 2).slice(0, 40);
    const tiles = await Promise.all(picked.map((f) => sharp(Buffer.from(f.data, "base64")).resize({ width: 240 }).toBuffer({ resolveWithObject: true })));
    const th = Math.max(...tiles.map((x) => x.info.height));
    const cols = Math.min(10, tiles.length);
    const rows = Math.ceil(tiles.length / cols);
    const label = (s) => Buffer.from(`<svg width="240" height="18"><rect width="240" height="18" fill="#111"/><text x="4" y="13" font-family="sans-serif" font-size="12" fill="#eee">${s}</text></svg>`);
    const comps = [];
    tiles.forEach((tile, i) => {
      const x = (i % cols) * 244;
      const y = Math.floor(i / cols) * (th + 22);
      comps.push({ input: tile.data, left: x, top: y + 18 });
      comps.push({ input: label(`${Math.round((picked[i].ts - t0) * 1000)} ms`), left: x, top: y });
    });
    strip = path.join(outDir, `${c.name}-${line}-${scheme}-${size}.jpg`);
    await sharp({ create: { width: cols * 244, height: rows * (th + 22), channels: 3, background: "#222" } }).composite(comps).jpeg({ quality: 70 }).toFile(strip);
  }
  return { fails: [...new Set(fails)], expect, seen: [...seen], frames: shown.length, firstAt: shown[0]?.t, heroFiles, strip, guardOffAt };
}

/*
 * A saved dock setup in a tab that draws no frames (in the background) and with the page's
 * scripts blocked (one that fails before hydration): the hold on what the setup moves
 * (html[data-dock-pending]) lifts after 2.5 s whatever happens, and the headline and the signup
 * never wait. Sampled on a timer (no animation frames here): the headline and the signup show
 * from the first sample in their final place, and the dock by 2.8 s.
 */
const HOLD_SETUP = { layouts: {}, edge: "left", size: "L", shape: "pill", battery: "ring" };
async function holdCase(browser, base, kind, size) {
  const [width, height] = size.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await ctx.addInitScript(
    ([D, setup, kind]) => {
      localStorage.setItem(D, JSON.stringify(setup));
      if (kind === "hidden-tab") {
        // As a tab in the background: hidden, and no frame is drawn (requestAnimationFrame never calls back).
        Object.defineProperty(document, "visibilityState", { get: () => "hidden" });
        Object.defineProperty(document, "hidden", { get: () => true });
        window.requestAnimationFrame = () => 0;
      }
      const t0 = performance.now();
      const shows = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || getComputedStyle(el).visibility === "hidden") return false;
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.05 || getComputedStyle(e).display === "none") return false;
        return [Math.round(r.x), Math.round(r.y)].join(",");
      };
      window.__hold = [];
      const id = setInterval(() => {
        if (document.querySelector("#top h1"))
          window.__hold.push({ t: Math.round(performance.now() - t0), h1: shows(document.querySelector("#top h1")), form: shows(document.querySelector("#top .hi-signup, #top .hi-card form")), dock: shows(document.querySelector("#top .kdock")), pending: document.documentElement.dataset.dockPending ?? null });
        if (performance.now() - t0 > 4500) clearInterval(id);
      }, 100);
    },
    [DOCK, HOLD_SETUP, kind],
  );
  const page = await ctx.newPage();
  if (kind === "no-scripts") await page.route(/\/_next\/static\/chunks\/.*\.js/, (r) => r.abort());
  await page.goto(base + "/", { waitUntil: "commit" });
  await page.waitForTimeout(5000);
  const s = await page.evaluate(() => window.__hold);
  await ctx.close();
  const fails = [];
  if (!s.length) fails.push("the hero never appeared");
  const first = s[0];
  for (const x of s) {
    if (!x.h1) fails.push(`${x.t} ms: the headline is not showing`);
    if (!x.form) fails.push(`${x.t} ms: the signup is not showing`);
    if (x.h1 && first?.h1 && x.h1 !== first.h1) fails.push(`${x.t} ms: the headline moved (${first.h1} to ${x.h1})`);
  }
  const dockAt = s.find((x) => x.dock)?.t;
  if (dockAt === undefined || dockAt > 2800) fails.push(`the dock ${dockAt === undefined ? "never showed" : `showed only at ${dockAt} ms`} (the hold lifts at 2.5 s)`);
  return { fails: [...new Set(fails)].slice(0, 8), dockAt, samples: s.length };
}

const base = arg("serve") ? await serve(Number(val("serve")) || 3437) : (val("base") ?? "http://localhost:3000");
const only = val("only")?.split(",");
const lines = val("lines")?.split(",") ?? ["fast", "slow"];
const schemes = val("schemes")?.split(",") ?? ["dark", "light"];
const sizes = val("sizes")?.split(",") ?? ["390x844", "1440x900", "1920x1080"];
const outDir = path.resolve(val("out") ?? path.join(ROOT, "first-paint-film"));
const strips = !!arg("strips");
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch(LAUNCH);
const results = [];
let failed = 0;
try {
  for (const c of CASES.filter((x) => !only || only.includes(x.name)))
    for (const line of lines)
      for (const scheme of schemes)
        for (const size of sizes) {
          let r;
          try {
            r = await runCase(browser, base, c, { line, scheme, size, outDir, strips });
          } catch (e) {
            r = { fails: [`error: ${e.message.split("\n")[0]}`] };
          }
          const id = `${c.name} ${line} ${scheme} ${size}`;
          results.push({ id, ...r });
          if (r.fails.length) failed++;
          console.log(`${r.fails.length ? "FAIL" : "ok  "} ${id.padEnd(40)} ${r.expect ?? ""} seen: ${(r.seen ?? []).join(" | ")} files: ${(r.heroFiles ?? []).join(" ")}${r.guardOffAt != null ? ` (guard off at ${r.guardOffAt} ms)` : ""}`);
          for (const f of r.fails.slice(0, 6)) console.log(`       ${f}`);
        }
  for (const kind of ["hidden-tab", "no-scripts"]) {
    if (only && !only.includes(`hold-${kind}`)) continue;
    for (const size of sizes.filter((x) => !x.startsWith("390"))) {
      let r;
      try {
        r = await holdCase(browser, base, kind, size);
      } catch (e) {
        r = { fails: [`error: ${e.message.split("\n")[0]}`] };
      }
      const id = `hold-${kind} ${size}`;
      results.push({ id, ...r });
      if (r.fails.length) failed++;
      console.log(`${r.fails.length ? "FAIL" : "ok  "} ${id.padEnd(40)} dock at ${r.dockAt ?? "-"} ms, ${r.samples ?? 0} samples`);
      for (const f of r.fails) console.log(`       ${f}`);
    }
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid);
}
fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 1));
console.log(`\n${results.length - failed} of ${results.length} cases hold the first frame${failed ? `; ${failed} fail` : ""}.`);
process.exit(failed ? 1 : 0);

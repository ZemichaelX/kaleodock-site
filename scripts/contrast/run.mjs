#!/usr/bin/env node
/**
 * Contrast and overflow check (round 25 guard rails). See scripts/contrast/README.md.
 *
 * Every route (read from the app, scripts/contrast/routes.mjs) at 1440x900, 1536x816,
 * 1920x1080, 1366x768 and 390x844 (and the home page's Scene switches at the tablet sizes, KD-383),
 * in Light and Dark system themes, before and after launch
 * (?checkout=1), with the CPU 4x slower and the cache off. It records frames from first
 * paint, while scrolling each whole page in steps, during all 8 Scene switches, during
 * light-to-dark and dark-to-light wallpaper picks, and with the Edit overlay, the
 * wallpaper picker and the menus open. In each frame it measures every visible text
 * element and control icon against the actual pixels behind it (probe.js, analyze.js).
 * Below 4.5:1 fails (3:1 for display text, 24 px and up or 18.66 px bold, and icons).
 * At 390 wide it also fails sideways scroll and names the widest element past the edge.
 *
 * Usage:
 *   node scripts/contrast/run.mjs [--base=http://localhost:3416 | --serve[=port]]
 *     [--route=/,/widgets] [--size=390x844,1440x900,1366x768] [--theme=light|dark]
 *     [--launched | --prelaunch] [--kind=page,scenes,hero] [--nogl]
 *     [--shard=3/40] [--out=dir] [--list] [--no-fail] [--quick] [--frames] [--eval=<js>]
 *   One shard locally:
 *     node scripts/contrast/run.mjs --base=http://localhost:3416 --route=/widgets --size=390x844 --theme=dark --launched
 *
 * Writes <out>/report.json, <out>/summary.md and <out>/crops/*.png (default out:
 * .next/contrast-report). Exits 1 when anything fails (unless --no-fail).
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverRoutes } from "./routes.mjs";
import { norm, renderSummary } from "./summary.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("contrast: Playwright is not installed (npm i --no-save playwright@1, or set NODE_PATH to a global install).");
  process.exit(2);
}

// ---- options ------------------------------------------------------------------------
const args = process.argv.slice(2);
const flag = (k) => {
  const i = args.findIndex((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  if (i < 0) return undefined;
  const a = args[i];
  if (a.includes("=")) return a.slice(a.indexOf("=") + 1);
  const next = args[i + 1];
  return next && !next.startsWith("--") ? next : true;
};
const list = (k) => (typeof flag(k) === "string" ? flag(k).split(",").map((s) => s.trim()).filter(Boolean) : null);

// Round 32 (owner): 1366 x 768, the most common laptop screen, is one of the sizes on every route.
export const SIZES = ["1440x900", "1536x816", "1920x1080", "1366x768", "390x844"];
// KD-383: tablets, the Scene switches only, before launch, light. The hero's tablet crops (the square
// for 768 to 1279 wide, the 16:10 one on landscape tablets) and its upright layout were measured
// nowhere in CI: Game's refund line read 2.11:1 at 820x1180 and the dock's "ENG" 4.43:1 at 1024x768.
export const TABLET_SIZES = ["1024x768", "820x1180"];
/** Every size a job can run at (--size takes only these). */
export const ALL_SIZES = [...SIZES, ...TABLET_SIZES];
export const THEMES = ["light", "dark"];
const LAUNCH = flag("launched") ? [true] : flag("prelaunch") ? [false] : [false, true];
const QUICK = !!flag("quick");
// Scene switches and picks: a frame every STEP ms for SPAN ms after the key or click.
const STEP = Number(flag("step")) || (QUICK ? 100 : 50);
const SPAN = Number(flag("span")) || 800;
const CPU = Number(flag("cpu")) || 4;
const OUT = resolve(ROOT, typeof flag("out") === "string" ? flag("out") : ".next/contrast-report");
const NOGL = !!flag("nogl");
const VERBOSE = !!flag("verbose");
const FRAMES = !!flag("frames");

const SCENE_KEYS = [
  ["1", "Focus"],
  // Round 34: straight back to the Scene painted first, then on. That return used the first
  // paint's layer, whose fade never started, and the ink waited about 12 s (HeroSceneWall).
  ["0", "Desktop"],
  ["1", "Focus"],
  ["2", "Game"],
  ["3", "Stream"],
  ["4", "Chill"],
  ["5", "Night"],
  ["6", "Code"],
  ["7", "Create"],
  ["0", "Desktop"],
];

// ---- the job list and shards ----------------------------------------------------------
/**
 * One job is one fresh browser context: a route at a size, theme and launch state, and
 * a kind: "page" (first paint, then the whole page in scroll steps; at 390 also the
 * overflow check and the phone menu), and on the home page "scenes" (all 8 Scene
 * switches) and "hero" (wallpaper picks, the picker, the Edit overlay, the dock's menus).
 * Weights are rough minutes on a CI runner, for packing jobs into shards.
 */
export function allJobs(routes = discoverRoutes(ROOT)) {
  const jobs = [];
  // Measured (round 25, local runs scaled to a runner): minutes per job.
  // #31 (2026-12-22): minutes measured on CI (the run on 8919655, means over the shards); the Scene
  // jobs got about 3x slower when the check began sampling every fade frame (60 Hz steps).
  const heavy = { "/": 4.9, "/widgets": 5, "/wallpapers": 1.5 };
  const SCENES_MIN = { "1920x1080": 37.4, "1536x816": 15.9, "1440x900": 18.5, "1366x768": 19.3, "390x844": 7.3 };
  const HERO_MIN = { "1920x1080": 21.2, "1536x816": 24.1, "1440x900": 13.9, "1366x768": 11.8, "390x844": 5 };
  for (const route of routes)
    for (const size of SIZES)
      for (const theme of THEMES)
        for (const launched of [false, true]) {
          const phone = size === "390x844";
          const sizeW = size === "1920x1080" ? 1.3 : size === "1536x816" ? 1.05 : 1;
          const pageW = (heavy[route] ?? 0.6) * (phone && route === "/widgets" ? 1.3 : 1);
          jobs.push({ route, size, theme, launched, kind: "page", w: pageW * sizeW });
          if (route === "/") {
            jobs.push({ route, size, theme, launched, kind: "scenes", w: SCENES_MIN[size] ?? 18 });
            jobs.push({ route, size, theme, launched, kind: "hero", w: HERO_MIN[size] ?? 14 });
            // Round 32: the Try it desk's Scene crossfades, frozen at 25, 50 and 75% (jobTour).
            if (!launched) jobs.push({ route, size, theme, launched, kind: "tour", w: phone ? 1.2 : 1.9 });
            // The CSS glass path (?nogl=1, what a browser without WebGL gets): the Scene switches.
            if (!launched && (size === "1440x900" || phone)) jobs.push({ route, size, theme, launched, kind: "scenes", nogl: true, w: phone ? 3.6 : 11 });
            // Overnight round: the Scene switches with reduced motion on (the ink changed at once
            // while the wallpaper still faded, dark text on Code's wallpaper for a frame).
            if (!launched && size === "1440x900") jobs.push({ route, size, theme, launched, kind: "scenes", reduced: true, w: 11.4 });
          }
        }
  if (routes.includes("/"))
    for (const size of TABLET_SIZES) jobs.push({ route: "/", size, theme: "light", launched: false, kind: "scenes", w: 16 });
  return jobs.map((j) => ({ ...j, id: jobId(j) }));
}
const jobId = (j) => `${j.kind}${j.nogl ? "-nogl" : ""}${j.reduced ? "-reduced" : ""} ${j.route} ${j.size} ${j.theme} ${j.launched ? "launched" : "prelaunch"}`;

/** Longest job first into the lightest shard: the same split on every machine. */
export function shardOf(jobs, n) {
  const bins = Array.from({ length: n }, () => ({ w: 0, jobs: [] }));
  const sorted = [...jobs].sort((a, b) => b.w - a.w || a.id.localeCompare(b.id));
  for (const j of sorted) {
    const b = bins.reduce((m, x) => (x.w < m.w ? x : m), bins[0]);
    b.w += j.w;
    b.jobs.push(j);
  }
  return bins;
}

function selectJobs() {
  let jobs = allJobs();
  const routes = list("route");
  const sizes = list("size");
  const theme = list("theme");
  const kinds = list("kind");
  if (routes) jobs = jobs.filter((j) => routes.includes(j.route));
  if (sizes) jobs = jobs.filter((j) => sizes.includes(j.size));
  if (theme) jobs = jobs.filter((j) => theme.includes(j.theme));
  if (kinds) jobs = jobs.filter((j) => kinds.includes(j.kind));
  jobs = jobs.filter((j) => LAUNCH.includes(j.launched));
  if (flag("overflow-only")) jobs = jobs.filter((j) => j.kind === "page" && j.size === "390x844").map((j) => ({ ...j, kind: "overflow", id: jobId({ ...j, kind: "overflow" }) }));
  if (NOGL) jobs = jobs.filter((j) => j.route === "/" && !j.nogl).map((j) => ({ ...j, nogl: true, id: jobId({ ...j, nogl: true }) }));
  // --reduced: only the jobs run with reduced motion on (the CI matrix's scenes-reduced).
  if (flag("reduced")) jobs = jobs.filter((j) => j.reduced);
  const sh = flag("shard");
  if (typeof sh === "string") {
    const [i, n] = sh.split("/").map(Number);
    jobs = shardOf(jobs, n)[i - 1].jobs;
  }
  return jobs;
}

// ---- server ---------------------------------------------------------------------------
let server = null;
async function startServer(port) {
  const { spawn } = await import("node:child_process");
  server = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "start", "-p", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    detached: process.platform !== "win32",
  });
  server.stderr.on("data", (d) => process.stderr.write(`[next] ${d}`));
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(base + "/robots.txt");
      if (r.ok) return base;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("contrast: next start did not answer in 60 s");
}
function stopServer() {
  if (!server) return;
  try {
    if (process.platform !== "win32") process.kill(-server.pid, "SIGTERM");
    else server.kill();
  } catch {}
  server = null;
}

// ---- one frame ------------------------------------------------------------------------
const PROBE = readFileSync(join(HERE, "probe.js"), "utf8");
const ANALYZE = readFileSync(join(HERE, "analyze.js"), "utf8");
const cropName = (s) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 90);

class Recorder {
  constructor(job, page, cdp, analyzer) {
    Object.assign(this, { job, page, cdp, analyzer });
    this.frame = 0;
    this.measured = 0;
    this.failures = [];
    this.excluded = { hidden: 0, faded: 0, offscreen: 0, occluded: 0, cut: 0, notPainted: 0, fading: 0, inactive: 0, unconfirmed: 0 };
    /** KD-423: elements left out of a frame because the window's edge cut them (probe.js), and every
     *  element judged in some frame: one only ever cut is NOT JUDGED and fails the job. */
    this.cutSeen = new Map();
    this.judged = new Set();
    /** Items that failed one pair of shots and passed the second (measure()): listed, and limited. */
    this.unconfirmed = [];
    /** Frames where two visible dock items overlapped (measure()): the job fails on any. */
    this.overlaps = [];
    this.unstable = 0;
    this.notes = [];
    this.cropped = new Set();
    this.states = [];
    this.timing = { collect: 0, shots: 0, analyze: 0 };
  }
  async shot() {
    const { data } = await this.cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, captureBeyondViewport: false });
    return data;
  }
  /** Measure the frame on screen. The page is frozen for it and stays frozen after. */
  async sample(state) {
    const T = this.timing;
    // The page is frozen while it is measured, so the CPU throttle (which is there to test
    // the page's own timing) is lifted for the measurement and put back after.
    if (CPU > 1) await this.cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    try {
      return await this.measure(state, T);
    } finally {
      if (CPU > 1) await this.cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU }).catch(() => {});
    }
  }
  async measure(state, T) {
    let col;
    let s1;
    let s2;
    let stable = false;
    for (let attempt = 0; attempt < 3 && !stable; attempt++) {
      if (attempt) await this.page.evaluate((ms) => window.__kdc.runFor(ms), 16);
      let t = Date.now();
      const r = await this.page.evaluate(() => {
        const m = window.__kdc.freeze();
        const c = window.__kdc.collect();
        return { m, c, sig: window.__kdc.inkSig(), pending: window.__kdc.pending };
      });
      T.collect += Date.now() - t;
      col = r.c;
      t = Date.now();
      // An animation paused before its start time resolved (probe.js): the compositor kept
      // running its own copy (an Edit tray already gone from the first shot while the style held
      // it at full opacity), and only a style change sends it the paused state. So one round
      // trip through the ink-off style and a throwaway shot first: both shots then show the
      // paused frame.
      if (r.pending) {
        await this.page.evaluate(() => window.__kdc.hideInk());
        await this.shot();
        await this.page.evaluate(() => window.__kdc.showInk());
      }
      s1 = await this.shot();
      await this.page.evaluate(() => window.__kdc.hideInk());
      s2 = await this.shot();
      const after = await this.page.evaluate(() => ({ m: window.__kdc.showInk(), sig: window.__kdc.inkSig() }));
      T.shots += Date.now() - t;
      stable = after.m === r.m && after.sig === r.sig;
    }
    if (!stable) this.unstable++;
    this.lastStable = stable;
    // #31: no dock item over another on any frame (a chip sliding across its neighbour, or a
    // leaving chip left on top of the live ones). Visible items only; more than 4 px both ways.
    const over = await this.page
      .evaluate(() => {
        const items = [...document.querySelectorAll("#top [data-dock-item]")].filter((e) => {
          const s = getComputedStyle(e);
          let o = 1;
          for (let p = e; p; p = p.parentElement) o *= +getComputedStyle(p).opacity;
          return s.visibility === "visible" && o > 0.05 && e.getBoundingClientRect().width > 0;
        });
        // The visible part only: each box clipped by the ancestors that clip their overflow (the
        // dock's app strip clips the apps past its edge; a clipped-away part cannot stack on anything).
        const r = items.map((e) => {
          const b = e.getBoundingClientRect();
          let { left, top, right, bottom } = b;
          for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
            const st = getComputedStyle(p);
            const cx = /hidden|clip|auto|scroll/.test(st.overflowX);
            const cy = /hidden|clip|auto|scroll/.test(st.overflowY);
            if (!cx && !cy) continue;
            const c = p.getBoundingClientRect();
            if (cx) (left = Math.max(left, c.left)), (right = Math.min(right, c.right));
            if (cy) (top = Math.max(top, c.top)), (bottom = Math.min(bottom, c.bottom));
          }
          return { left, top, right: Math.max(left, right), bottom: Math.max(top, bottom) };
        });
        for (let i = 0; i < r.length; i++)
          for (let j = i + 1; j < r.length; j++) {
            const w = Math.min(r[i].right, r[j].right) - Math.max(r[i].left, r[j].left);
            const h = Math.min(r[i].bottom, r[j].bottom) - Math.max(r[i].top, r[j].top);
            if (w > 4 && h > 4) return `${items[i].dataset.dockItem} and ${items[j].dataset.dockItem} overlap ${Math.round(w)}x${Math.round(h)}px`;
          }
        return null;
      })
      .catch(() => null);
    if (over) this.overlaps.push(`${state} (frame ${this.frame}): ${over}`);
    const frame = this.frame++;
    this.states.push(`${frame} ${state} t=${col.t} y=${col.scrollY} n=${col.items.length}${col.heroShare != null ? ` share=${col.heroShare}` : ""}`);
    if (VERBOSE) console.log(`  ${this.states.at(-1)} (${JSON.stringify(T)}) analyzer ${await this.analyzer.evaluate(() => window.__kdcT)}`);
    // --eval=<expression>: logged for every frame (debugging what the page held in it).
    if (typeof flag("eval") === "string") console.log(`  ${frame} ${state}: ${await this.page.evaluate(flag("eval")).catch((e) => String(e))}`);
    for (const k of Object.keys(col.excluded)) this.excluded[k] += col.excluded[k];
    for (const c of col.cut ?? []) {
      const k = `${c.kind}|${norm(c.sel)}|${norm(c.text)}`;
      if (!this.cutSeen.has(k)) this.cutSeen.set(k, { ...c, state, frame: this.frame - 1 });
    }
    if (!col.items.length) return { frame, fails: 0 };
    const ta = Date.now();
    let res = await this.analyzer.evaluate((a) => window.__kdcAnalyze(a), { s1, s2, items: col.items, crops: 40 });
    T.analyze += Date.now() - ta;
    // #31: a failing frame is shot again before it counts. The page is frozen, so a real failure
    // reads the same in a second pair of shots; a pair whose ink-off shot lagged a commit (a
    // badge mounting: its icon in the first shot, not yet its dark disc in the second) does not.
    // Only items that fail in both pairs count; the others are noted, never dropped silently.
    const failsIn = (rs) => rs.map((r, i) => !!r.painted && r.ratio < col.items[i].required && !col.items[i].inactive && !col.items[i].fading);
    const first = failsIn(res);
    if (first.some(Boolean)) {
      const c1 = await this.shot();
      await this.page.evaluate(() => window.__kdc.hideInk());
      const c2 = await this.shot();
      await this.page.evaluate(() => window.__kdc.showInk());
      const res2 = await this.analyzer.evaluate((a) => window.__kdcAnalyze(a), { s1: c1, s2: c2, items: col.items, crops: 40 });
      const again = failsIn(res2);
      // An item the second pair cannot read (no glyph pixels between its shots: gone, hidden,
      // moved, faded out) is never a pass and never a blank: it stays unconfirmed, with the
      // reason from the page (K.why), and counts toward the same limits.
      const whys = await this.page
        .evaluate((list) => list.map(([i, box]) => window.__kdc.why(i, box)), col.items.map((it, i) => [i, it.boxes?.[0]]).filter(([i]) => first[i] && !again[i] && !res2[i].painted))
        .catch((e) => [`page not readable: ${String(e).slice(0, 80)}`]);
      let w = 0;
      res = res.map((r, i) => {
        if (!first[i] || again[i]) return r;
        this.excluded.unconfirmed = (this.excluded.unconfirmed || 0) + 1;
        const it = col.items[i];
        const r2 = res2[i];
        const second = r2.painted ? { ratio: r2.ratio, ink: r2.ink, bg: r2.bg } : { unread: `not measured in the second pair (${r2.glyph ?? 0} glyph px differ between its shots): ${whys[w++] ?? "no reason read"}` };
        this.unconfirmed.push({ frame: this.frame, state, sel: it.sel, text: String(it.text ?? "").slice(0, 40), required: it.required, stable: this.lastStable, first: { ratio: r.ratio, ink: r.ink, bg: r.bg }, second });
        return { ...r, ratio: col.items[i].required };
      });
    }
    let fails = 0;
    col.items.forEach((it, i) => {
      const r = res[i];
      if (!r.painted) return void this.excluded.notPainted++;
      this.measured++;
      this.judged.add(`${it.kind}|${norm(it.sel)}|${norm(it.text)}`);
      if (r.ratio >= it.required) return;
      // #31 (2026-12-22): every frame of a wallpaper crossfade counts. Frames where the new
      // wallpaper painted 25% to 75% of the hero used to be left out; they are where a light-to-
      // dark fade is mid-grey and no ink reads, and that exemption hid it (2.33:1 seen on a real
      // Focus-to-Desktop switch). The crossfade scrim now holds the ink there (cssXfade.ts).
      // A disabled control: WCAG 1.4.3 sets no contrast for an inactive component.
      if (it.inactive) return void this.excluded.inactive++;
      // Text in its own fade or roll (orchestrator, #31, 2026-12-22): its opacity or an ancestor's
      // animating with the panel it sits on, or a digit rolling in its slot. Exempt at any opacity
      // for the length of that animation; measured at rest once it ends. Text at full opacity
      // over a changing wallpaper is never in its own fade (the wallpaper is not its ancestor), and
      // the wallpaper and ink guard stays strict per switch (jobScenes).
      if (it.fading) return void this.excluded.fading++;
      fails++;
      const f = {
        job: this.job.id,
        route: this.job.route,
        size: this.job.size,
        theme: this.job.theme,
        launched: this.job.launched,
        nogl: !!this.job.nogl,
        kind: it.kind,
        state,
        frame,
        t: col.t,
        scrollY: col.scrollY,
        sel: it.sel,
        text: it.text,
        px: it.px,
        weight: it.weight,
        opacity: it.opacity,
        ratio: r.ratio,
        pxRatio: r.pxRatio,
        required: it.required,
        ink: r.ink,
        bg: r.bg,
        box: it.boxes[0],
        unstable: !stable || undefined,
        // The pixels read clearly although the computed ink does not: a paint that lags the style.
        mismatch: (it.kind === "text" && !it.pixelInk && r.pxRatio >= it.required * 1.5) || undefined,
      };
      const key = `${this.job.id}|${state.split(" @")[0]}|${norm(it.sel)}|${norm(it.text)}`;
      if (r.crop && !this.cropped.has(key)) {
        this.cropped.add(key);
        const name = `${cropName(this.job.id)}--f${frame}--${cropName(it.sel + " " + it.text)}.png`;
        mkdirSync(join(OUT, "crops"), { recursive: true });
        writeFileSync(join(OUT, "crops", name), Buffer.from(r.crop, "base64"));
        f.crop = `crops/${name}`;
      }
      this.failures.push(f);
    });
    // Round 35: a failing frame logs what the desk's protection was in it (CI's artifacts are not
    // always at hand): the keys' and dock's classes, the keys' glass fill, the wallpaper layers.
    if (fails) {
      // #31: what is under each failing item, at its centre (the top 6 elements, from the top):
      // a surface that is not the item's own (a badge, a tray, a shadow's owner) shows here.
      const fl = this.failures.filter((f) => f.frame === frame).slice(0, 4);
      const under = await this.page
        .evaluate((pts) => pts.map(({ x, y, sel }) => {
          const st = document.elementsFromPoint(x, y).slice(0, 6).map((e) => {
            const s = getComputedStyle(e);
            const name = (e.getAttribute("aria-label") || (typeof e.className === "string" ? e.className : e.tagName)).toString().trim().split(/\s+/).slice(0, 2).join(".");
            return `${name.slice(0, 26)}[bg ${s.backgroundColor.replace(/ /g, "")} o${(+s.opacity).toFixed(2)}${s.visibility !== "visible" ? " " + s.visibility : ""}${s.boxShadow !== "none" ? " shadow" : ""}]`;
          });
          return `${sel.slice(-40)} @${Math.round(x)},${Math.round(y)}: ${st.join(" > ")}`;
        }), fl.map((f) => ({ x: f.box.x + f.box.w / 2, y: f.box.y + f.box.h / 2, sel: f.sel })))
        .catch(() => []);
      for (const u of under) console.log(`    UNDER frame ${frame} ${state}: ${u}`);
      const diag = await this.page
        .evaluate(() => {
          const keys = document.querySelector("[data-desk-keys]");
          const kg = keys?.querySelector(".kg");
          const face = document.querySelector("[data-tour-stage] .kd-face, .kd-face");
          const walls = [...document.querySelectorAll("[data-xfade-wall] > *")].map((e) => Number(getComputedStyle(e).opacity).toFixed(2)).join("/");
          const g = window.__kdGlass;
          const eng = g ? { mode: g.effective, showing: g.desktopShowing, mix: Math.round(g.mix * 1000) / 1000, drawnMix: Math.round((g.drawnMix ?? -1) * 1000) / 1000, drawnShare: Math.round((g.drawnShare ?? -1) * 1000) / 1000 } : null;
          const css = [...document.querySelectorAll("#top .wall-in, #top .hero-custom-wall")].map((e) => Number(getComputedStyle(e).opacity).toFixed(2)).join("/");
          // 2026-12-22: the hero canvas's own state. A CI frame (#30, 1536 dark, Desktop to Focus
          // @750ms) had the engine report Focus fully drawn while the pixels were the CSS layers'
          // 56/44 mix: was the canvas hidden, transparent, lost or not on screen?
          const cv = document.querySelector("#top canvas.gl");
          const cvs = cv ? getComputedStyle(cv) : null;
          let lost = null;
          try {
            // Only a canvas the engine already draws with (getContext on a bare canvas would make one).
            const gl = cv && window.__kdGlass?.effective === "webgl" ? cv.getContext("webgl2") || cv.getContext("webgl") : null;
            lost = gl ? gl.isContextLost() : null;
          } catch {}
          const canvas = cv ? { op: cvs.opacity, vis: cvs.visibility, disp: cvs.display, w: cv.width, h: cv.height, lost } : null;
          return JSON.stringify({ keys: keys?.className.trim().replace(/\s+/g, " ").slice(0, 80), kgFill: kg ? getComputedStyle(kg).backgroundColor : null, kgOpacity: kg ? getComputedStyle(kg).opacity : null, face: face?.className.trim().replace(/\s+/g, " ").slice(0, 80), walls, css, canvas, eng, tone: document.querySelector("#top [data-tone]")?.getAttribute("data-tone"), scene: document.documentElement.dataset.scene, y: Math.round(scrollY) });
        })
        .catch((e) => String(e));
      console.log(`    DIAG frame ${frame} ${state}: ${diag}`);
    }
    // --frames: the whole first shot of every frame with a failure, for reading a crop in context.
    if (fails && FRAMES) {
      mkdirSync(join(OUT, "frames"), { recursive: true });
      writeFileSync(join(OUT, "frames", `${cropName(this.job.id)}--f${frame}.png`), Buffer.from(s1, "base64"));
      writeFileSync(join(OUT, "frames", `${cropName(this.job.id)}--f${frame}-bg.png`), Buffer.from(s2, "base64"));
    }
    return { frame, fails };
  }
  async runFor(ms) {
    return this.page.evaluate((m) => window.__kdc.runFor(m), ms);
  }
  /** Let the page run until the DOM has been quiet for `quiet` ms (at least min, at most max). */
  async settle(min = 400, quiet = 300, max = 3000) {
    return this.page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min, quiet, max });
  }
  /** Frames every STEP ms for SPAN ms after an action (the action runs while frozen, then time starts). */
  async series(state, span = SPAN, step = STEP) {
    // #31 (2026-12-22): which samples caught the hero's wallpaper mid-crossfade, and whether the
    // crossfade changed the wallpaper's tone (light to dark or back). jobScenes needs at least one
    // mid-fade sample of every such switch, so a check whose clock skips the fade can't pass.
    this.fade = { toneChange: false, mid: 0, flipped: false };
    // What the visitor sees: the hero's ink tone (.desktop[data-tone]) and whether the picture is
    // mid-crossfade (the canvas's painted share with WebGL glass, else any CSS wallpaper layer's
    // opacity; a CSS layer waits for its image and can start well after the key).
    const look = () =>
      this.page
        .evaluate(() => {
          const g = window.__kdGlass;
          const tone = document.querySelector("#top .desktop")?.getAttribute("data-tone") ?? null;
          const gl = !!g && g.effective === "webgl" && g.desktopShowing;
          const ops = [...document.querySelectorAll("#top .wall-in, #top .hero-custom-wall")].map((e) => Number(getComputedStyle(e).opacity));
          const share = gl ? g.drawnShare : null;
          const mid = gl ? share > 0.15 && share < 0.85 : ops.some((o) => o > 0.15 && o < 0.85);
          // A CSS layer not fully shown yet (still waiting for its image at 0, or fading) counts.
          const moving = gl ? g.mix < 1 || (g.drawnMix ?? 1) < 1 : ops.some((o) => o < 0.98);
          const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100);
          const trace = `${tone} ${gl ? `gl mix ${r2(g.mix)} drawn ${r2(g.drawnMix)} share ${r2(share)}${g.waitingFor ? " waiting" : ""}` : `css ${ops.map(r2).join("/")}`}`;
          return { tone, mid, moving, toneChange: !!g?.toneChange && g.mix < 1, trace };
        })
        .catch(() => null);
    const first = await look();
    const tone0 = first?.tone;
    if (first?.toneChange) this.fade.toneChange = true;
    this.fade.trace = [];
    const note = (f) => {
      if (!f) return;
      this.fade.trace.push(f.trace);
      if (f.toneChange) this.fade.toneChange = true;
      if (f.mid) this.fade.mid++;
      if (f.tone !== tone0) this.fade.flipped = true;
    };
    // While a change of tone is on screen and not yet caught mid-fade, the clock steps 16 ms (a
    // frame) instead of `step`, so a fade that starts late or runs short is still sampled inside.
    const fine = 16;
    const next = () => (this.fade.toneChange && !this.fade.mid && f?.moving ? fine : step);
    let t = 0;
    let f = null;
    while (t <= span) {
      await this.sample(`${state} @${t}ms`);
      note((f = await look()));
      const d = next();
      if (t + d > span) break;
      await this.runFor(d);
      t += d;
    }
    // A change of tone not finished on screen yet (its layer waiting for an image, a slow runner):
    // keep sampling until the ink has changed and no layer is mid-fade, up to 3 s more.
    for (let extra = 0; this.fade.toneChange && (!this.fade.flipped || f?.moving) && extra < 3000; ) {
      const d = next();
      await this.runFor(d);
      t += d;
      extra += d;
      await this.sample(`${state} @${t}ms`);
      note((f = await look()));
    }
    await this.settle();
    await this.sample(`${state} @settled`);
  }
}

// In-page helpers that need the probe (added to it once per page).
const HELPERS = `
(() => {
  const K = window.__kdc;
  const st = K.realSetTimeout;
  // Run the page for ms of its own time, then freeze at the start of the next frame. On a
  // slow, throttled page a frame can take longer than ms: then every frame is a sample.
  // Round 25b: it freezes in a task after the frame, not inside the frame's animation
  // callbacks. Frozen from inside them, the page's own callbacks for that frame (which run after
  // ours) were held while its CSS animations had already moved on: a picture no screen ever
  // shows (a wallpaper layer at full opacity with the ink its callback was about to change).
  K.runFor = (ms) => new Promise((r) => {
    // #31: a slow runner frame counts as one 60 Hz frame (probe.js, K.onFrame), so it can't carry
    // a fade past every sample.
    K.cap(true);
    K.thaw();
    const t0 = K.now();
    let done = false;
    const stop = () => { if (done) return; done = true; st(() => { K.onFrame(null); K.freeze(); K.cap(false); r(K.now()); }, 0); };
    const tick = (t) => { if (done) return; K.onFrame(t); if (K.now() - t0 >= ms) stop(); else K.realRaf(tick); };
    K.realRaf(tick);
    st(stop, ms * 4 + 1000);
  });
  K.runUntilQuiet = ({ min, quiet, max }) => new Promise((r) => {
    K.cap(false);
    K.thaw();
    const t0 = performance.now();
    let last = K.mut, lastAt = t0;
    const tick = () => {
      const now = performance.now();
      if (K.mut !== last) { last = K.mut; lastAt = now; }
      if ((now - t0 >= min && now - lastAt >= quiet) || now - t0 >= max) { K.freeze(); r(Math.round(now - t0)); }
      else st(tick, 50);
    };
    st(tick, 50);
  });
  K.scrollTo = (y) => {
    const l = window.__lenis;
    if (l && l.scrollTo) l.scrollTo(y, { immediate: true, force: true });
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
    return Math.round(window.scrollY);
  };
})();`;

async function newPage(browser, job) {
  const [w, h] = job.size.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: job.theme, reducedMotion: job.reduced ? "reduce" : "no-preference" });
  await ctx.addInitScript({ content: PROBE + HELPERS });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
  return { ctx, page, cdp, errors };
}

function urlFor(base, job) {
  const q = ["glassdebug", "glassguard=off"];
  if (job.launched) q.push("checkout=1");
  if (job.nogl) q.push("nogl=1");
  return `${base}${job.route}?${q.join("&")}`;
}

// ---- the job kinds --------------------------------------------------------------------
async function loadQuietly(rec, base) {
  await rec.page.goto(urlFor(base, rec.job), { waitUntil: "load", timeout: 120000 });
  await rec.page.evaluate(() => document.fonts && document.fonts.ready);
  await rec.page.evaluate(() => window.__kdc.freeze());
  await rec.settle(1500, 500, 6000);
}

/** First paint: frames from the first contentful paint until the page has settled. */
async function firstPaint(rec, base) {
  await rec.page.goto(urlFor(base, rec.job), { waitUntil: "commit", timeout: 120000 });
  const t0 = Date.now();
  // Wait for the first contentful paint (the page is not frozen yet).
  while (Date.now() - t0 < 60000) {
    const painted = await rec.page.evaluate(() => performance.getEntriesByName("first-contentful-paint").length > 0).catch(() => false);
    if (painted) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  let quietFrames = 0;
  let lastMut = -1;
  for (let i = 0; i < (QUICK ? 12 : 40); i++) {
    await rec.sample(`first paint @frame${i}`);
    const st = await rec.page.evaluate(() => ({ ready: document.readyState, fonts: document.fonts ? document.fonts.status : "loaded", t: window.__kdc.now(), mut: window.__kdc.mut }));
    quietFrames = st.mut === lastMut ? quietFrames + 1 : 0;
    lastMut = st.mut;
    if (st.ready === "complete" && st.fonts === "loaded" && st.t > 2500 && quietFrames >= 2) break;
    await rec.runFor(i < 10 ? 100 : 250);
  }
}

async function scrollPage(rec, overflow, measure = true) {
  const vh = rec.page.viewportSize().height;
  const step = Math.round(vh * 0.6);
  let y = 0;
  let worst = null;
  const check = async (at) => {
    const o = await rec.page.evaluate(() => window.__kdc.overflow());
    if (o.culprit && (!worst || o.culprit.over > worst.culprit.over)) worst = { ...o, scrollY: at };
  };
  for (let i = 0; i < 200; i++) {
    const at = await rec.page.evaluate((yy) => window.__kdc.scrollTo(yy), y);
    // --quick keeps only the settled frame of each step.
    if (measure && !QUICK) {
      await rec.runFor(50);
      await rec.sample(`scroll y=${at} @50ms`);
    }
    await rec.settle(300, 250, 2500);
    if (measure) await rec.sample(`scroll y=${at} @settled`);
    if (overflow) await check(at);
    const H = await rec.page.evaluate(() => document.documentElement.scrollHeight);
    if (at + vh >= H - 2 || (i > 0 && at < y - 2)) break;
    y = Math.min(y + step, H - vh);
  }
  await rec.page.evaluate(() => window.__kdc.scrollTo(0));
  await rec.settle(300, 250, 2000);
  if (overflow) await check(0);
  return worst;
}

/** --overflow-only: the sideways-scroll check alone (load, scroll through, no contrast frames). */
async function jobOverflow(rec, base) {
  await loadQuietly(rec, base);
  return scrollPage(rec, true, false);
}

/**
 * A real mouse click at the element's centre. (locator.click() waits for "scheduled
 * navigations" after the click, which can stall for a long time on a 4x-throttled page.)
 */
async function tap(page, loc) {
  await loc.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
  const b = await loc.boundingBox({ timeout: 10000 });
  if (!b) throw new Error("tap: the element has no box");
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}

async function openAndSample(rec, name, selector, { span = 500, step = 100, close = "Escape" } = {}) {
  const el = rec.page.locator(selector).first();
  if (!(await el.count()) || !(await el.isVisible().catch(() => false))) {
    rec.notes.push(`${name}: no visible opener (${selector}) at this size`);
    return false;
  }
  await rec.page.evaluate(() => window.__kdc.thaw());
  await tap(rec.page, el);
  // Round 25b: frozen after the first frame the action renders (a freeze in the same task as
  // the action held a transition the compositor had already run: a tray gone from the screen
  // while its style still said it was there).
  await rec.runFor(0);
  await rec.series(`${name} open`, span, step);
  if (close) {
    await rec.page.evaluate(() => window.__kdc.thaw());
    await rec.page.keyboard.press(close);
    await rec.runFor(0);
    await rec.series(`${name} closing`, 300, 100);
  }
  return true;
}

async function jobPage(rec, base) {
  await firstPaint(rec, base);
  await rec.settle(500, 400, 4000);
  const phone = rec.job.size.startsWith("390x");
  const overflow = await scrollPage(rec, phone);
  if (phone) await openAndSample(rec, "phone menu", ".topnav-menu");
  return overflow;
}

/** The hero's ink tone (the Scene's, or a picked wallpaper's). */
const inkTone = (rec) => rec.page.evaluate(() => document.querySelector("#top .desktop")?.getAttribute("data-tone") ?? null);

/**
 * #31: every wallpaper change on the hero that changes the ink's tone (a Scene switch, a pick in
 * the wallpaper picker) must have its own sample inside its visible fade, or it fails. A change
 * whose ink never follows fails too. `before` is the ink's tone before the change.
 */
async function fadeGuard(rec, what, before) {
  // A change of tone is a change whose ink ends in another tone than it started, whatever the
  // engine reported (a fade that finished inside one frame would otherwise not count).
  if (before !== (await inkTone(rec))) rec.fade.toneChange = rec.fade.flipped = true;
  if (rec.job.reduced) return;
  if (rec.fade.toneChange && !rec.fade.flipped)
    throw new Error(`${what}: the wallpaper's tone changes but the hero's ink had not changed 3.8 s after it.`);
  // Every change of tone, each on its own: at least one sample inside its visible fade, or it
  // fails. One flash on one switch is enough to fail (it is how the 1.96:1 frame hid).
  if (rec.fade.toneChange && rec.fade.flipped && !rec.fade.mid)
    throw new Error(`${what}: the wallpaper's tone changed but no sample caught the picture mid-crossfade (share or layer opacity between 0.15 and 0.85), so it can't pass on it. Samples: ${rec.fade.trace.join(" | ")}`);
}

async function jobScenes(rec, base) {
  await loadQuietly(rec, base);
  await rec.page.evaluate(() => window.__kdc.scrollTo(0));
  await rec.settle();
  let from = "Desktop";
  for (const [key, name] of SCENE_KEYS) {
    const before = await inkTone(rec);
    // #31: the key in the page, frozen right after (pressSceneKey), as the tour does. Thawed for a
    // Playwright key press, the page ran the whole 250 ms crossfade in the round trip, unsampled.
    await pressSceneKey(rec, key);
    await rec.series(`scene ${from} to ${name}`);
    await fadeGuard(rec, `scene ${from} to ${name}`, before);
    from = name;
  }
}

/** The picker's thumbnails, lightest and darkest (mean luminance of the loaded image). */
async function thumbTones(page) {
  return page.evaluate(async () => {
    const out = [];
    const thumbs = [...document.querySelectorAll(".wpk-panel .wpk-thumb, [role=dialog] .wpk-thumb")];
    for (const [i, b] of thumbs.entries()) {
      const img = b.querySelector("img");
      if (!img) continue;
      if (!img.complete) await new Promise((r) => ((img.onload = r), (img.onerror = r), setTimeout(r, 1500)));
      try {
        const c = document.createElement("canvas");
        c.width = 24;
        c.height = 15;
        const x = c.getContext("2d");
        x.drawImage(img, 0, 0, 24, 15);
        const d = x.getImageData(0, 0, 24, 15).data;
        let s = 0;
        for (let k = 0; k < d.length; k += 4) s += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
        out.push({ i, lum: s / (d.length / 4) / 255, label: b.getAttribute("aria-label") });
      } catch {}
    }
    return out;
  });
}

async function pickWallpaper(rec, which, label) {
  const opener = rec.page.locator("#top .wpk-btn").first();
  await rec.page.evaluate(() => window.__kdc.thaw());
  if (!(await rec.page.locator(".wpk-panel, [role=dialog] .wpk-thumb").first().isVisible().catch(() => false))) {
    // Round 25c: wait for the opener like the other steps (openAndSample) instead of erroring the
    // whole job: on a slow runner the dock can take longer than tap()'s 10s to show it. A pick
    // that cannot run is recorded, not hidden.
    const shown = await opener.waitFor({ state: "visible", timeout: 30000 }).then(() => true, () => false);
    if (!shown) {
      rec.notes.push(`wallpaper pick (${label}): the picker button (#top .wpk-btn) did not show in 30s`);
      return null;
    }
    await tap(rec.page, opener);
    await rec.page.waitForTimeout(700);
  }
  const tones = (await thumbTones(rec.page)).sort((a, b) => a.lum - b.lum);
  if (tones.length < 2) {
    rec.notes.push(`wallpaper pick: fewer than two thumbnails in the picker`);
    return null;
  }
  const t = which === "light" ? tones[tones.length - 1] : tones[0];
  // Clicked in the page, then frozen after the first frame it renders.
  // (The panel re-renders around a pick, which a locator can chase for a long time.)
  const before = await inkTone(rec);
  const ok = await rec.page.evaluate((i) => {
    const b = document.querySelectorAll(".wpk-panel .wpk-thumb, [role=dialog] .wpk-thumb")[i];
    // #31: on the check's 60 Hz clock from the click on, as a Scene key (pressSceneKey).
    window.__kdc.cap(true);
    window.__kdc.thaw();
    if (b) b.click();
    return !!b;
  }, t.i);
  // Frame 0 is the first frame the pick renders (round 25b: frozen after it, as every action).
  await rec.runFor(0);
  if (!ok) {
    rec.notes.push(`wallpaper pick: the thumbnail went away before the click`);
    return null;
  }
  const what = `${label} (${(t.label || "").split(":")[0]})`;
  await rec.series(what);
  await fadeGuard(rec, what, before);
  return t;
}

async function jobHero(rec, base) {
  await loadQuietly(rec, base);
  await rec.page.evaluate(() => window.__kdc.scrollTo(0));
  await rec.settle();
  // The wallpaper picker, open.
  if (await openAndSample(rec, "wallpaper picker", "#top .wpk-btn", { close: null })) {
    // Light, then dark (light to dark), then light again (dark to light).
    await pickWallpaper(rec, "light", "pick light wallpaper");
    await pickWallpaper(rec, "dark", "pick light-to-dark wallpaper");
    await pickWallpaper(rec, "light", "pick dark-to-light wallpaper");
    await rec.page.evaluate(() => window.__kdc.thaw());
    await rec.page.keyboard.press("Escape");
    await rec.settle();
  }
  // The Edit overlay.
  await openAndSample(rec, "edit overlay", '#top [data-edit-toggle]', { span: 800, step: 100 });
  await rec.settle();
  // The dock's menus (tray flyouts), then the phone menu.
  const MENUS = [
    ["control center", '#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]'],
    ["calendar flyout", '#top button[data-tile="clock"]'],
    ["notifications flyout", '#top button[aria-label*="otification"]'],
    ["phone menu", ".topnav-menu"],
  ];
  for (const [name, sel] of MENUS) {
    await openAndSample(rec, name, sel);
    await rec.settle();
  }
}

/**
 * Round 32 (owner): the Try it desk's Scene crossfade, on every pair its autoplay plays
 * (Code, Game, Night, the Desktop and back to Code, and the chapter loop's Code to the
 * Desktop), frozen where the new wallpaper paints 25, 50 and 75% of the picture, then
 * settled. The autoplay is paused first, so the frames come from the keys alone and land on
 * the same moments on every run: what failed by luck on a scroll frame fails here every time.
 */
const TOUR_STEPS = [
  ["6", "Code"],
  ["2", "Game"],
  ["5", "Night"],
  ["0", "Desktop"],
  ["6", "Code"],
  ["0", "Desktop"],
];
/*
 * 2026-12-22: a Scene key pressed in the page, and the page frozen after the first frame it
 * renders, in one step. The runner's own Alt+digit (thaw, then a key down and a key up over the
 * DevTools protocol, then runFor) let a page at 4x CPU run free for 0.5 to 1 s of its own time
 * between the thaw and the first freeze: the Try it wallpaper's 0.7 s crossfade was over before
 * its "25%" sample, and the 25, 50 and 75% samples all read the frame after it (one layer, read
 * as 100%). The Scene shortcut listens on window for keydown with altKey and e.code (state.tsx).
 */
async function pressSceneKey(rec, key) {
  return rec.page.evaluate((key) => {
    const K = window.__kdc;
    K.cap(true);
    K.thaw();
    const o = { key: String(key), code: `Digit${key}`, altKey: true, bubbles: true, cancelable: true };
    window.dispatchEvent(new KeyboardEvent("keydown", o));
    window.dispatchEvent(new KeyboardEvent("keyup", o));
    return K.runFor(0);
  }, key);
}

async function jobTour(rec, base) {
  await loadQuietly(rec, base);
  const page = rec.page;
  // The desk in the middle of the viewport (the section mounts when it comes near).
  const centre = () =>
    page.evaluate(() => {
      const w = document.querySelector("#try [data-xfade-wall]") ?? document.querySelector("#try");
      const r = w.getBoundingClientRect();
      return window.__kdc.scrollTo(Math.max(0, window.scrollY + r.top + r.height / 2 - innerHeight / 2));
    });
  await centre();
  await rec.settle(1500, 500, 8000);
  // The section mounts after a first input (DeferredSection: scroll, wheel, key...) once it is
  // near, and its code arrives over the network in real time, not on the page's clock. So: a
  // real wheel input, then wait up to 30 s of both clocks (CI's runners took longer than the
  // settle above). A check that cannot run is an error, never a pass with nothing measured.
  const mounted = () => page.evaluate(() => !!document.querySelector("#try [data-xfade-wall]"));
  const vp = page.viewportSize() ?? { width: 800, height: 600 };
  await page.mouse.move(vp.width / 2, vp.height / 2).catch(() => {});
  await page.mouse.wheel(0, 1).catch(() => {});
  await page.mouse.move(1, vp.height / 2).catch(() => {});
  for (let i = 0; i < 60 && !(await mounted()); i++) {
    await centre();
    await rec.runFor(500);
    await page.waitForTimeout(500);
  }
  if (!(await mounted())) throw new Error("tour: the Try it desk (#try [data-xfade-wall]) did not mount in 30 s");
  await centre();
  await rec.settle();
  const paused = await page.evaluate(() => {
    const b = document.querySelector('#try [aria-label="Pause the tour"]');
    if (b) b.click();
    return !!b;
  });
  if (!paused) rec.notes.push("tour: no Pause the tour button; the autoplay may move the desk between frames");
  await rec.settle();
  // The incoming layer's opacity while two layers crossfade; null with one (not mounted, or over).
  const share = () =>
    page.evaluate(() => {
      const w = document.querySelector("#try [data-xfade-wall]");
      if (!w) return -1;
      const kids = [...w.children];
      if (kids.length < 2) return null;
      const top = kids.find((k) => getComputedStyle(k).zIndex === "1") ?? kids[kids.length - 1];
      return parseFloat(getComputedStyle(top).opacity);
    });
  let from = null;
  for (const [key, name] of TOUR_STEPS) {
    await pressSceneKey(rec, key);
    if (from) {
      // One layer reads as no crossfade: a fade that ended between two steps is sampled once,
      // named so, never three times under 25, 50 and 75% (2026-12-22).
      let over = false;
      for (const at of [0.25, 0.5, 0.75]) {
        let v = await share();
        for (let i = 0; i < 300 && v !== null && v !== -1 && v < at; i++) {
          await rec.runFor(8);
          v = await share();
        }
        if (v === null) {
          over = true;
          break;
        }
        await rec.sample(`tour ${from} to ${name} @${Math.round(at * 100)}%`);
      }
      if (over) {
        rec.notes.push(`tour ${from} to ${name}: the crossfade was over before a sample; sampled after it`);
        await rec.sample(`tour ${from} to ${name} @fade over`);
      }
    }
    await rec.settle(900, 300, 4000);
    if (from) await rec.sample(`tour ${from} to ${name} @settled`);
    from = name;
  }
}

// ---- main -----------------------------------------------------------------------------
async function main() {
  // KD-383 (orchestrator): a run that judges nothing is red, with the reason. A size the tool doesn't
  // know matched no job, and the run said "0 failing measurements" and passed.
  const unknown = (list("size") ?? []).filter((x) => !ALL_SIZES.includes(x));
  if (unknown.length) {
    console.error(`contrast: no jobs at ${unknown.join(", ")}: the sizes are ${ALL_SIZES.join(", ")} (tablets: the Scene switches, before launch, light). Nothing was judged.`);
    return 1;
  }
  const jobs = selectJobs();
  if (!jobs.length && !flag("list")) {
    console.error("contrast: no job matches these options (route, size, theme, kind, launch state). Nothing was judged.");
    return 1;
  }
  if (flag("list")) {
    // The split CI uses (SHARDS in .github/workflows/site-checks.yml).
    const n = typeof flag("shard") === "string" ? null : Number(process.env.SHARDS) || 40;
    if (n) for (const [i, b] of shardOf(allJobs(), n).entries()) console.log(`shard ${i + 1}/${n}: ${b.jobs.length} jobs, weight ${b.w.toFixed(1)}`);
    for (const j of jobs) console.log(j.id);
    console.log(`${jobs.length} jobs`);
    return 0;
  }
  let base = typeof flag("base") === "string" ? flag("base").replace(/\/$/, "") : process.env.CONTRAST_BASE_URL;
  if (flag("serve")) base = await startServer(typeof flag("serve") === "string" ? flag("serve") : process.env.PORT || 3416);
  if (!base) {
    console.error("contrast: give --base=<url> or --serve[=port]");
    return 2;
  }
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--font-render-hinting=none", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  // The analyzer page. Round 25b: made again when it crashed (a renderer killed for memory took
  // every later job down with it), and a job whose page or analyzer crashed runs once more.
  let actx = null;
  let analyzer = null;
  const freshAnalyzer = async () => {
    await actx?.close().catch(() => {});
    actx = await browser.newContext({ viewport: { width: 200, height: 200 } });
    analyzer = await actx.newPage();
    await analyzer.addScriptTag({ content: ANALYZE });
  };
  await freshAnalyzer();
  const crashed = (e) => /Target crashed|has been closed|Target closed|Page crashed/i.test(String(e));

  const report = { meta: { base, startedAt: new Date().toISOString(), cpu: CPU, step: STEP, span: SPAN, quick: QUICK, args }, jobs: [], failures: [], reported: [], overflow: [] };
  const t0 = Date.now();
  for (const [n, job] of jobs.entries()) {
    const tj = Date.now();
    let rec;
    let errors;
    let error = null;
    let overflow = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const p = await newPage(browser, job);
      errors = p.errors;
      rec = new Recorder(job, p.page, p.cdp, analyzer);
      error = null;
      overflow = null;
      try {
        if (job.kind === "page") overflow = await jobPage(rec, base);
        else if (job.kind === "scenes") await jobScenes(rec, base);
        else if (job.kind === "hero") await jobHero(rec, base);
        else if (job.kind === "tour") await jobTour(rec, base);
        else if (job.kind === "overflow") overflow = await jobOverflow(rec, base);
      } catch (e) {
        error = String(e && e.stack ? e.stack : e).slice(0, 800);
      }
      await p.ctx.close().catch(() => {});
      if (!error || !crashed(error)) break;
      await freshAnalyzer();
      if (attempt === 0) console.log(`  ${job.id}: a page crashed (${error.split("\n")[0]}); running it again`);
    }
    const ms = Date.now() - tj;
    // The owner's 0.2 rule (decisions.md, 2026-12-16): a miss of under 0.2 in a single frame of
    // an animation ("... @<time or %>") is reported, not failed. Per element in this job: every
    // failing measurement within 0.2 of its ratio, all from one frame, and that frame mid-move.
    // Anything at rest, two frames or more, or 0.2 short or worse still fails.
    {
      const by = new Map();
      for (const f of rec.failures) {
        const k = f.sel + "|" + f.text;
        (by.get(k) ?? by.set(k, []).get(k)).push(f);
      }
      const near = new Set();
      for (const fs of by.values())
        if (new Set(fs.map((f) => f.frame)).size === 1 && fs.every((f) => /@\d/.test(f.state ?? "") && f.ratio >= f.required - 0.2)) for (const f of fs) near.add(f);
      if (near.size) {
        report.reported.push(...rec.failures.filter((f) => near.has(f)));
        rec.failures = rec.failures.filter((f) => !near.has(f));
        for (const f of near) if (f === [...near].find((g) => g.sel === f.sel && g.text === f.text))
          console.log(`    REPORTED ${f.ratio.toFixed(2)} < ${f.required} (one frame, under 0.2) ${f.sel.slice(0, 70)} "${String(f.text).slice(0, 30)}" | ${f.state} | frame ${f.frame} | ink ${f.ink} bg ${f.bg}`);
      }
    }
    // #31 (orchestrator): an unconfirmed item (failed one pair of shots, passed the next) never
    // vanishes. Each is logged with its readings; the job fails when one element is unconfirmed
    // on two frames or more, or when it has more than 3: a real one-frame bug that only shows some
    // of the time is what the check is for.
    for (const u of rec.unconfirmed)
      console.log(
        `    UNCONFIRMED ${u.first.ratio} then ${u.second.unread ? "unread" : u.second.ratio} (< ${u.required}) ${u.sel.slice(0, 70)} "${u.text.slice(0, 30)}" | ${u.state} | frame ${u.frame}${u.stable === false ? " (first pair unstable: the page changed between its shots)" : ""} | ${u.first.ink} on ${u.first.bg}, then ${u.second.unread ?? `${u.second.ink} on ${u.second.bg}`}`,
      );
    // KD-423: an element the window's edge cut in every frame it showed, never judged whole.
    const notJudged = [...rec.cutSeen].filter(([k]) => !rec.judged.has(k)).map(([, c]) => c);
    for (const c of notJudged) console.log(`    NOT JUDGED ${c.kind} ${c.sel.slice(0, 70)} "${String(c.text).slice(0, 30)}" | cut by the window's edge in every frame it showed (first: ${c.state}, frame ${c.frame})`);
    if (!error && notJudged.length) error = `NOT JUDGED: ${notJudged.length} element(s) only ever cut by the window's edge, never judged whole: ${notJudged.slice(0, 3).map((c) => `${c.kind} ${c.sel.slice(-50)} "${String(c.text).slice(0, 30)}"`).join("; ")}`;
    if (!error && rec.overlaps.length) error = `dock items overlap on ${rec.overlaps.length} frame(s): ${rec.overlaps.slice(0, 3).join("; ")}`;
    if (!error && rec.unconfirmed.length) {
      const frames = new Map();
      for (const u of rec.unconfirmed) (frames.get(u.sel + "|" + u.text) ?? frames.set(u.sel + "|" + u.text, new Set()).get(u.sel + "|" + u.text)).add(u.frame);
      const repeat = [...frames].find(([, fs]) => fs.size >= 2);
      if (repeat) error = `unconfirmed on ${repeat[1].size} frames: ${repeat[0].slice(-80)} failed one pair of shots and passed the next, on more than one frame (a flicker that shows some of the time)`;
      else if (rec.unconfirmed.length > 3) error = `${rec.unconfirmed.length} unconfirmed items in one run (more than 3): failures that show in one pair of shots and not the next`;
    }
    if (overflow) report.overflow.push({ route: job.route, size: job.size, theme: job.theme, launched: job.launched, ...overflow });
    report.failures.push(...rec.failures);
    report.jobs.push({ id: job.id, ...job, frames: rec.frame, measured: rec.measured, failures: rec.failures.length, excluded: rec.excluded, cutElements: [...rec.cutSeen].map(([k, c]) => ({ kind: c.kind, sel: c.sel, text: c.text, firstCut: `${c.state}, frame ${c.frame}`, judged: rec.judged.has(k) })), unstableFrames: rec.unstable, unconfirmed: rec.unconfirmed, notes: rec.notes, states: rec.states, timing: rec.timing, pageErrors: errors.slice(0, 5), error, ms });
    const uniq = new Set(rec.failures.map((f) => f.sel + f.text)).size;
    console.log(`[${n + 1}/${jobs.length}] ${job.id}: ${rec.frame} frames, ${rec.measured} measured, ${rec.failures.length} failing (${uniq} elements)${overflow ? `, OVERFLOW ${overflow.scrollWidth}px by ${overflow.culprit.sel}` : ""}${error ? `, ERROR ${error.split("\n")[0]}` : ""} (${(ms / 1000).toFixed(0)} s)`);
    // Round 25b: name the failing elements in the log too (the worst frame of each), so a
    // CI run explains itself without downloading the artifact.
    const worst = new Map();
    for (const f of rec.failures) {
      const k = f.sel + "|" + f.text;
      if (!worst.has(k) || f.ratio < worst.get(k).ratio) worst.set(k, f);
    }
    for (const f of [...worst.values()].sort((a, b) => a.ratio - b.ratio).slice(0, 12))
      console.log(`    FAIL ${f.ratio.toFixed(2)} < ${f.required} ${f.kind} ${f.sel.slice(0, 70)} "${String(f.text).slice(0, 30)}" | ${f.state} | frame ${f.frame} t${Math.round(f.t ?? 0)} | ink ${f.ink} bg ${f.bg}`);
    // Round 25c: and its notes (a step that could not run at this size or on this runner).
    for (const note of rec.notes ?? []) console.log(`    NOTE ${note}`);
    writeFileSync(join(OUT, "report.json"), JSON.stringify(report));
  }
  report.meta.ms = Date.now() - t0;
  // KD-383: a job that measured nothing judged nothing (overflow-only jobs measure no text).
  for (const j of report.jobs) if (!j.measured && j.kind !== "overflow" && !j.error) j.error = "measured nothing: no text or icon was judged in any frame";
  const nothing = report.jobs.filter((j) => !j.measured && j.kind !== "overflow").length;
  await browser.close();
  stopServer();
  writeFileSync(join(OUT, "report.json"), JSON.stringify(report));
  const md = renderSummary([report]);
  writeFileSync(join(OUT, "summary.md"), md);
  const bad = report.failures.length + report.overflow.length + report.jobs.filter((j) => j.error).length;
  if (nothing) console.log(`\ncontrast: ${nothing} of ${report.jobs.length} jobs measured nothing. Nothing judged is a failure.`);
  console.log(`\n${report.failures.length} failing measurements, ${report.overflow.length} overflow, ${report.jobs.filter((j) => j.error).length} job errors in ${(report.meta.ms / 60000).toFixed(1)} min. Report: ${OUT}`);
  return bad && !flag("no-fail") ? 1 : 0;
}

process.on("SIGINT", () => {
  stopServer();
  process.exit(130);
});
main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e);
    stopServer();
    process.exit(2);
  },
);

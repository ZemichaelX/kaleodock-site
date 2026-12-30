#!/usr/bin/env node
/**
 * KD-585 (tester, 2026-12-27): does the hero's ink ever stand on a picture it doesn't belong to
 * when a Scene's picture comes late? A one-off proof on a given build, frame by frame, on the
 * page's own frozen clock (contrast/probe.js, contrast/helpers.js). Not a CI job.
 *
 * Every copy of the picked Scene's hero file (the engine's fetch and the CSS layer's image) is held
 * from the page's first load, so it is not there at the pick, and let go a set time after the pick
 * (page time). The headline's ink is read in each measured frame against the frame without the ink
 * (two screenshots), so the figure is against the picture actually painted under it.
 *
 * Groups:
 * - A:  a visible page, one pick (Desktop to Focus on a dark system, Desktop to Game on a light one).
 * - A2: a visible page, 1 then 2 (200 ms later), both files held, each let go `hold` after its pick.
 * - A3: 1, 2, 3, 200 ms apart, all held. A0: 1, then 0 (back to the Desktop) while 1 is held.
 * - B:  the Scene changes while the tab is hidden (document.hidden and visibilityState overridden
 *       here, visibilitychange sent, and the page's animation frames held while hidden, as in a
 *       real background tab; its timers, idle callbacks and the network run). Shown (a) before the
 *       file is there, (b) after it has arrived. Measured from the first visible frame.
 * - C:  the hero scrolled off screen at the pick (the engine's deskOnScreen false), scrolled back
 *       before the file is there. Measured from the first frame back on screen.
 * - F:  the fault put back on purpose (the ink written at the pick: every tone group and the hero's
 *       own items, the headline's .hi-text, set to the new Scene's): must come out red.
 *
 * A case is an error, never a pass, when it was not what it says: the glass mode, a file already
 * there at the pick, hidden not true at the pick (B), the hero still on screen at the pick (C).
 *
 *   node scripts/ink-proof.mjs --base=URL [--only=A,A2,B,C,F] [--sizes=1440x900,390x844]
 *     [--holds=300,1000,3000] [--modes=webgl,css] [--schemes=dark,light] [--out=DIR] [--jobs=2]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`));
const val = (n) => arg(n)?.split("=").slice(1).join("=");
const list = (n, d) => (val(n) || d).split(",").filter(Boolean);

const PROBE = fs.readFileSync(path.join(HERE, "contrast/probe.js"), "utf8");
const HELPERS = fs.readFileSync(path.join(HERE, "contrast/helpers.js"), "utf8");
// A hidden tab, by hand (Playwright keeps pages visible): document.hidden and visibilityState
// follow __kdHidden, and while hidden the page's animation frames wait (a background tab runs
// none). The probe's own frame loop (runFor, K.realRaf) still runs, so the page's timers, idle
// callbacks and the network go on.
const VIS = `(() => {
  let hidden = false;
  Object.defineProperty(Document.prototype, "hidden", { configurable: true, get: () => hidden });
  Object.defineProperty(Document.prototype, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
  const raf = window.requestAnimationFrame, caf = window.cancelAnimationFrame;
  let seq = 0;
  const waiting = new Map(), live = new Map();
  window.requestAnimationFrame = (cb) => {
    const id = ++seq;
    if (hidden) waiting.set(id, cb);
    else live.set(id, raf((t) => { live.delete(id); cb(t); }));
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    waiting.delete(id);
    if (live.has(id)) { caf(live.get(id)); live.delete(id); }
  };
  // What a screenshot of a background tab does: its frames run once while document.hidden stays true.
  window.__kdHiddenFrame = () => {
    const n = waiting.size;
    for (const [id, cb] of [...waiting]) { waiting.delete(id); live.set(id, raf((t) => { live.delete(id); cb(t); })); }
    return n;
  };
  // W cases: idle callbacks wait (the engine's start gate opens on load plus an idle moment, or on
  // the first input), so WebGL starts with the pick's own keydown. Let go right after the pick.
  if (window.__kdHoldIdle && window.requestIdleCallback) {
    const ric = window.requestIdleCallback.bind(window);
    const q = [];
    window.requestIdleCallback = (cb) => (q.push(cb), q.length);
    window.__kdIdleGo = () => {
      window.requestIdleCallback = ric;
      for (const cb of q.splice(0)) ric(cb);
    };
  }
  window.__kdHidden = (h) => {
    hidden = h;
    if (!h) for (const [id, cb] of [...waiting]) { waiting.delete(id); live.set(id, raf((t) => { live.delete(id); cb(t); })); }
    document.dispatchEvent(new Event("visibilitychange"));
    return document.hidden;
  };
})();`;

const AA = 4.5;
const SIZES = list("sizes", "1440x900,390x844");
const HOLDS = list("holds", "300,1000,3000").map(Number);
const MODES = list("modes", "webgl,css");
const SCHEMES = list("schemes", "dark,light");
const ONLY = list("only", "A,A2,A3,A0,B,C,F");
// Not in the default run: Bs (two frames while hidden, as a screenshot of a background tab does), N (a file that never comes,
// off screen at the pick) and Nv (a file that never comes, on screen).
const OUT = path.resolve(val("out") || "ink-proof-out");
const JOBS = Number(val("jobs") || 2);
const base = val("base") || "http://localhost:3000";

/** A wall id as the engine names it (a Scene, or "custom:<url>" for the Desktop's night pair or a pick) as a Scene. */
const sceneOfWall = (w) => (!w ? "?" : w.startsWith("custom:") ? (w.match(/\/wallpapers\/scenes\/([a-z]+)\//)?.[1] ?? (/\/wallpapers\/desktop\//.test(w) ? "desktop" : w)) : w);
/** The tone of each wallpaper on screen (data-tone is the wallpaper's tone; the ink is the other). */
const wallTone = (wall, scheme) => (wall === "desktop" ? scheme : { focus: "light", game: "dark", stream: "dark", chill: "light", night: "dark", code: "dark", create: "light" }[wall] ?? "?");
/** First pick: to the other tone (dark system: Desktop's night pair to Focus; light: Desktop to Game). */
const firstPick = (scheme) => (scheme === "dark" ? { key: "1", scene: "focus" } : { key: "2", scene: "game" });

function cases() {
  const out = [];
  for (const size of SIZES)
    for (const mode of MODES)
      for (const scheme of SCHEMES) {
        const p = firstPick(scheme);
        if (ONLY.includes("A")) for (const hold of HOLDS) out.push({ group: "A", size, mode, scheme, hold, picks: [p] });
        if (ONLY.includes("A2")) for (const hold of HOLDS) out.push({ group: "A2", size, mode, scheme, hold, picks: [{ key: "1", scene: "focus" }, { key: "2", scene: "game", at: 200 }] });
        if (ONLY.includes("A3")) out.push({ group: "A3", size, mode, scheme, hold: 1000, picks: [{ key: "1", scene: "focus" }, { key: "2", scene: "game", at: 200 }, { key: "3", scene: "stream", at: 400 }] });
        if (ONLY.includes("A0")) for (const hold of HOLDS) out.push({ group: "A0", size, mode, scheme, hold, picks: [{ key: "1", scene: "focus" }, { key: "0", scene: "desktop", at: 200 }] });
        if (ONLY.includes("B")) for (const when of ["a", "b"]) out.push({ group: "B", size, mode, scheme, hold: 1000, picks: [p], hidden: when });
        if (ONLY.includes("C")) out.push({ group: "C", size, mode, scheme, hold: 1000, picks: [p], offscreen: true });
        if (ONLY.includes("Bs")) out.push({ group: "Bs", size, mode, scheme, hold: 1000, picks: [p], hidden: "a", hiddenFrames: 2 });
        if (ONLY.includes("N")) out.push({ group: "N", size, mode, scheme, hold: Infinity, picks: [p], offscreen: true, runMs: 14000 });
        // W (tester, on 4b7c52a): WebGL still warming up at the pick. (a) 1, then 0 while 1's file is
        // held: the canvas must show itself once it is ready. (b) one pick whose file never comes.
        if (ONLY.includes("Wa") && mode === "webgl") out.push({ group: "Wa", size, mode, scheme, hold: Infinity, picks: [{ key: "1", scene: "focus" }, { key: "0", scene: "desktop", at: 200 }], warm: true, runMs: 8000 });
        if (ONLY.includes("Wb") && mode === "webgl") out.push({ group: "Wb", size, mode, scheme, hold: Infinity, picks: [p], warm: true, runMs: 14000 });
        if (ONLY.includes("Nv")) out.push({ group: "Nv", size, mode, scheme, hold: Infinity, picks: [p], runMs: 14000 });
      }
  if (ONLY.includes("F")) for (const mode of MODES) out.push({ group: "F", size: "1440x900", mode, scheme: "light", hold: 1000, picks: [firstPick("light")], fault: true });
  return out;
}

const label = (c) => `${c.group} ${c.size} ${c.mode} ${c.scheme === "dark" ? "dark system" : "light system"}${c.picks.length > 1 ? ` (${c.picks.map((p) => p.key).join(" then ")})` : ""} ${c.hold === Infinity ? "" : `hold ${c.hold}`}${c.hidden ? ` shown ${c.hidden === "a" ? "before" : "after"} the file` : ""}${c.hiddenFrames ? `, ${c.hiddenFrames} frames run while hidden` : ""}${c.offscreen ? " off screen" : ""}${c.hold === Infinity ? ", the file never comes" : ""}${c.fault ? " FAULT PUT BACK" : ""}${c.warm ? ", WebGL warming up at the pick" : ""}`;

// KD-663: the hero is the light Four petals on a dark system too; these dark cases put on Four petals at night, as a visitor would.
const NIGHT_PICK = 'try{localStorage.setItem("kaleo:wallpaper-picks:v1",JSON.stringify({desktop:"desktop/four-petals-night"}))}catch(e){}';

async function runCase(browser, c) {
  const [w, h] = c.size.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: c.scheme, reducedMotion: "no-preference" });
  await ctx.addInitScript({ content: (c.scheme === "dark" ? NIGHT_PICK : "") + (c.warm ? "window.__kdHoldIdle = true;" : "") + PROBE + HELPERS + VIS });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  const scenes = [...new Set(c.picks.map((p) => p.scene))];
  // Every copy of each picked Scene's hero file, held from the first load until let go.
  const held = Object.fromEntries(scenes.map((s) => [s, { list: [], open: false, kinds: new Set(), seen: 0, arrived: 0 }]));
  const which = (url) => scenes.find((s) => url.includes(`/wallpapers/scenes/${s}/hero-`));
  await page.route(/\/wallpapers\/scenes\/[a-z]+\/hero-/, (r) => {
    const s = which(r.request().url());
    if (!s) return r.continue();
    const H = held[s];
    H.seen++;
    H.kinds.add(r.request().resourceType());
    if (H.open) r.continue();
    else H.list.push(r);
  });
  page.on("requestfinished", (q) => {
    const s = which(q.url());
    if (s) held[s].arrived++;
  });
  const letGo = async (s) => {
    const H = held[s];
    H.open = true;
    for (const r of H.list.splice(0)) await r.continue().catch(() => {});
  };
  const res = { label: label(c), case: c, frames: 0, worst: null, fails: [], notes: [] };
  try {
    const q = c.mode === "webgl" ? "/?glassdebug&glassguard=off" : "/?glassdebug&glassfault=init";
    if (c.warm) {
      await page.goto(base + q, { waitUntil: "load", timeout: 120000 });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      await page.evaluate(() => window.__kdc.freeze());
      await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 1500, quiet: 500, max: 6000 });
      const w = await page.evaluate(() => ({ effective: window.__kdGlass.effective, showing: !!window.__kdGlass.desktopShowing, held: !!window.__kdIdleGo }));
      if (w.showing || w.effective === "webgl" || !w.held) throw new Error(`not set up: WebGL not held back (glass ${w.effective}, canvas showing ${w.showing}, idle held ${w.held})`);
      res.notes.push(`WebGL held back until the pick: glass ${w.effective}, canvas not showing`);
    } else {
      await page.goto(base + q, { waitUntil: "load", timeout: 120000 });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      await page.evaluate(() => window.__kdc.freeze());
      await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 1500, quiet: 500, max: 6000 });
      await page.evaluate(() => window.__kdc.scrollTo(0));
      await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 400, quiet: 300, max: 3000 });
      const mode = await page.evaluate(() => ({ effective: window.__kdGlass?.effective, showing: !!window.__kdGlass?.desktopShowing }));
      if (c.mode === "webgl" ? !(mode.effective === "webgl" && mode.showing) : !(mode.effective === "css" && !mode.showing))
        throw new Error(`not set up: glass ${mode.effective}, canvas showing ${mode.showing} (wanted ${c.mode})`);
      res.notes.push(`mode ${mode.effective}, canvas showing ${mode.showing}`);
    }
    await page.evaluate(() => {
      const l = document.querySelector("#top .wall-first, #top .wall-in");
      window.__wallBox = l ? l.parentElement : null;
    });
    const run = (ms) => page.evaluate((m) => window.__kdc.runFor(m), ms);
    const now = () => page.evaluate(() => window.__kdc.now());

    if (c.offscreen) {
      await page.evaluate(() => window.__kdc.scrollTo(Math.round(innerHeight * 2.5)));
      let off = false;
      for (let i = 0; i < 40 && !off; i++) {
        await run(10);
        off = await page.evaluate(() => window.__kdGlass.deskOnScreen === false);
      }
      if (!off) throw new Error("not set up: the hero is still on screen (deskOnScreen) after scrolling away");
      res.notes.push("hero off screen at the pick (deskOnScreen false)");
    }
    if (c.hidden) {
      const hid = await page.evaluate(() => window.__kdHidden(true));
      if (!hid) throw new Error("not set up: document.hidden is not true");
    }

    // The state of one frame: the desk's tone, the engine's painted values and walls, the CSS layers.
    const state = () =>
      page.evaluate(() => {
        const g = window.__kdGlass;
        const box = window.__wallBox;
        const layers = box
          ? [...box.children]
              .filter((el) => el.classList.contains("wall-first") || el.classList.contains("wall-in") || /url\(/.test(el.style.background || ""))
              .map((el) => {
                const src = (el.querySelector("img")?.currentSrc || el.querySelector("img")?.src || "") + " " + (el.style.background || "");
                const m = src.match(/\/wallpapers\/scenes\/([a-z]+)\//);
                return { wall: m ? m[1] : /\/wallpapers\/desktop\//.test(src) || el.classList.contains("wall-first") ? "desktop" : "?", o: Number(getComputedStyle(el).opacity), anim: el.classList.contains("wall-in"), img: !!el.querySelector("img")?.complete && !!el.querySelector("img")?.naturalWidth };
              })
          : [];
        return {
          hidden: document.hidden,
          tone: document.querySelector("#top h1")?.closest("[data-tone]")?.getAttribute("data-tone"),
          deskTone: document.querySelector("#top .desktop")?.getAttribute("data-tone"),
          showing: !!g.desktopShowing,
          effective: g.effective,
          onScreen: g.deskOnScreen,
          mix: g.mix,
          drawnMix: g.drawnMix,
          share: g.drawnShare,
          wallA: g.wallA,
          wallB: g.wallB,
          sceneB: g.sceneB,
          waiting: g.waitingFor,
          layers,
          wallAnims: [...document.querySelectorAll("#top .wall-in")].flatMap((e) => e.getAnimations()).filter((a) => a.playState !== "finished").length,
        };
      });
    // What is painted under the headline, and how much of the latest pick's picture.
    const painted = (s0, target) => {
      let s = s0;
      if (s.showing) {
        s = { ...s, wallA: sceneOfWall(s.wallA), wallB: sceneOfWall(s.wallB) };
        const p = s.share >= 0.5 ? s.wallB : s.wallA;
        const share = s.waiting === target ? 0 : s.wallB === target ? s.share : s.wallA === target ? 1 - s.share : 0;
        return { wall: p, share };
      }
      const L = s.layers;
      if (!L.length) return { wall: "?", share: 0 };
      const top = L[L.length - 1];
      const wall = top.o >= 0.5 || L.length === 1 ? top.wall : L[L.length - 2].wall;
      const t = L.find((l) => l.wall === target);
      const share = !t ? 0 : t === top ? top.o : top.o < 1 ? t.o * (1 - top.o) : 0;
      return { wall, share };
    };

    /** The headline's ink against the frame without it: the 10th percentile of its pixels (1 if none show). Worked out in the page. */
    const headline = async () => {
      const { ink, box, op } = await page.evaluate(() => {
        const e = document.querySelector("#top h1");
        const r = e.getBoundingClientRect();
        let op = 1;
        for (let x = e; x; x = x.parentElement) op *= Number(getComputedStyle(x).opacity);
        return { op, ink: getComputedStyle(e).color, box: { x: Math.max(0, Math.floor(r.x)), y: Math.max(0, Math.floor(r.y)), width: Math.ceil(r.width), height: Math.ceil(Math.min(r.height, innerHeight - Math.max(0, r.y))) } };
      });
      if (box.height < 4) return { cr: null };
      const rgb = ink.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
      const A = (await page.screenshot({ clip: box })).toString("base64");
      await page.evaluate(() => window.__kdc.hideInk());
      const B = (await page.screenshot({ clip: box })).toString("base64");
      await page.evaluate(() => window.__kdc.showInk());
      const cr = await page.evaluate(
        async ({ A, B, rgb }) => {
          const read = async (b64) => {
            const img = new Image();
            img.src = "data:image/png;base64," + b64;
            await img.decode();
            const cv = new OffscreenCanvas(img.width, img.height);
            const g = cv.getContext("2d", { willReadFrequently: true });
            g.drawImage(img, 0, 0);
            return g.getImageData(0, 0, img.width, img.height).data;
          };
          const [a, b] = [await read(A), await read(B)];
          const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
          const L = (r, g, bb) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bb);
          const li = L(rgb[0], rgb[1], rgb[2]);
          const rs = [];
          for (let k = 0; k < a.length; k += 4) {
            if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 60) {
              const lb = L(b[k], b[k + 1], b[k + 2]);
              rs.push((Math.max(li, lb) + 0.05) / (Math.min(li, lb) + 0.05));
            }
          }
          if (rs.length < 20) return null;
          rs.sort((p, q) => p - q);
          return rs[Math.floor(rs.length * 0.1)];
        },
        { A, B, rgb },
      );
      // No ink pixels: the text is not drawn. In its own fade (opacity under 1 on it or a parent, the
      // hero's text coming back on screen) that is not a reading (the site's contrast rule exempts
      // an element in its own fade); at full opacity it is ink lost in the picture, 1:1.
      if (cr == null) return op < 0.99 ? { cr: null, fading: op } : { cr: 1, ink: rgb };
      return { cr, ink: rgb };
    };

    // The pick(s).
    const press = (key) =>
      page.evaluate((key) => {
        const K = window.__kdc;
        K.cap(true);
        K.thaw();
        const o = { key, code: `Digit${key}`, altKey: true, bubbles: true, cancelable: true };
        window.dispatchEvent(new KeyboardEvent("keydown", o));
        window.dispatchEvent(new KeyboardEvent("keyup", o));
        return K.runFor(0).then(() => ({ t: K.now(), hidden: document.hidden }));
      }, key);
    // At the pick: none of the picked files has arrived, by the network and by the page.
    const atPick = async (s) => {
      const entries = await page.evaluate((s) => performance.getEntriesByType("resource").filter((e) => e.name.includes(`/wallpapers/scenes/${s}/hero-`)).length, s);
      if (held[s].arrived || entries) throw new Error(`not set up: ${s}'s file was already there at the pick (${held[s].arrived} arrived, ${entries} in the page's resource list)`);
    };
    const pickT = {};
    const target = () => c.picks[Object.keys(pickT).length - 1].scene;
    await atPick(c.picks[0].scene);
    const p0 = await press(c.picks[0].key);
    pickT[c.picks[0].scene] = p0.t;
    if (c.hidden && !p0.hidden) throw new Error("not set up: document.hidden was not true at the pick");
    if (c.hidden) res.notes.push("document.hidden true at the pick (set by hand, visibilitychange sent)");
    if (c.hiddenFrames)
      for (let i = 0; i < c.hiddenFrames; i++) {
        const n = await page.evaluate(() => window.__kdHiddenFrame());
        await run(10);
        const hid = await page.evaluate(() => document.hidden);
        if (!hid) throw new Error("not set up: document.hidden turned false in a hidden frame");
        res.notes.push(`hidden frame ${i + 1}: ${n} waiting frame callback(s) run, document.hidden still true`);
      }
    if (c.fault)
      await page.evaluate((tone) => {
        // As the site's one writer does (lib/tone.ts): every group, and the hero's measured items (the headline's .hi-text).
        for (const el of document.querySelectorAll("[data-tone-group], #top [data-tone]")) el.dataset.tone = tone;
      }, wallTone(c.picks[0].scene, c.scheme));
    const t0 = p0.t;
    if (c.warm) await page.evaluate(() => window.__kdIdleGo && window.__kdIdleGo());

    let shown = !c.hidden;
    let onScreen = !c.offscreen;
    let doneAt = null;
    let released = 0;
    const maxMs = c.runMs ?? c.hold + (c.picks.at(-1).at ?? 0) + 3000;
    const rows = [];
    for (let f = 0; ; f++) {
      const t = (await now()) - t0;
      // The second pick, its file still held.
      for (const p of c.picks.slice(1))
        if (pickT[p.scene] == null && t >= p.at) {
          await atPick(p.scene);
          pickT[p.scene] = (await press(p.key)).t;
          res.notes.push(`${p.scene} picked at ${Math.round(t)} ms, ${c.picks[0].scene}'s file still held: ${!held[c.picks[0].scene].open}`);
        }
      // Each file let go `hold` after its own pick (page time).
      for (const s of scenes)
        if (pickT[s] != null && !held[s].open && (await now()) - pickT[s] >= c.hold) {
          res.notes.push(`${s}: ${held[s].list.length} request(s) held (${[...held[s].kinds].join(", ") || "none made"}), let go at ${Math.round(t)} ms`);
          await letGo(s);
          released = f;
        }
      // B: shown (a) before the file is there, at 400 ms; (b) once it has arrived and 300 ms more.
      if (!shown) {
        const s = c.picks[0].scene;
        const due = c.hidden === "a" ? t >= 400 : held[s].open && held[s].arrived > 0 && t >= c.hold + 300;
        if (due) {
          const arrivedNow = held[s].arrived;
          await page.evaluate(() => window.__kdHidden(false));
          shown = true;
          res.notes.push(`shown at ${Math.round(t)} ms, the file ${arrivedNow ? "there" : "not there yet"} (${arrivedNow} copy arrived)`);
          if (c.hidden === "a" && arrivedNow) throw new Error("not set up: the file was already there when the tab was shown");
          if (c.hidden === "b" && !arrivedNow) throw new Error("not set up: the file was not there when the tab was shown");
        }
      }
      // C: back on screen before the file is there.
      if (!onScreen && t >= 400) {
        if (held[c.picks[0].scene].arrived) throw new Error("not set up: the file was there before the hero came back on screen");
        await page.evaluate(() => window.__kdc.scrollTo(0));
        onScreen = true;
        res.notes.push(`back on screen at ${Math.round(t)} ms, the file not there yet`);
      }
      const s = await state();
      if (shown && onScreen) {
        const hl = await headline();
        if (hl.fading != null) res.fadingFrames = (res.fadingFrames || 0) + 1;
        if (hl.cr != null) {
          const pt = painted(s, target());
          const row = { f, t: Math.round(t), cr: hl.cr, tone: s.tone, painted: pt.wall, share: pt.share, showing: s.showing, waiting: s.waiting, mix: s.mix, drawnMix: s.drawnMix };
          rows.push(row);
          res.frames++;
          if (!res.worst || hl.cr < res.worst.cr) {
            res.worst = row;
            res.worstShot = await page.screenshot();
            await page.evaluate(() => window.__kdc.hideInk());
            res.worstShotNoInk = await page.screenshot();
            await page.evaluate(() => window.__kdc.showInk());
          }
        }
      }
      if (c.warm) {
        if (res.readyAt == null && s.effective === "webgl") res.readyAt = Math.round(t);
        if (res.shownAt == null && s.showing) res.shownAt = Math.round(t);
      }
      const tgt = target();
      const pt = painted(s, tgt);
      if (doneAt == null && Object.keys(pickT).length === c.picks.length && held[tgt].open && pt.wall === tgt && pt.share >= 0.999 && !s.wallAnims && s.tone === wallTone(tgt, c.scheme)) doneAt = t;
      if ((doneAt != null && t - doneAt >= 1000) || t > maxMs) break;
      // After a file is let go, give the network and the decoder real time between frames.
      if (released && f - released < 90) await page.waitForTimeout(25);
      await run(10);
    }
    if (doneAt == null && c.hold !== Infinity) res.fails.push(`the fade did not end on ${target()} with its ink within ${maxMs} ms`);
    for (const s of scenes) if (!held[s].seen) res.notes.push(`${s}: no request for its file was made`);
    const end = await state();
    const tgt = target();
    if (c.hold === Infinity) res.notes.push(`after ${Math.round(maxMs / 1000)} s with no file: headline tone ${end.tone}, painted ${painted(end, tgt).wall}`);
    else if (end.tone !== wallTone(tgt, c.scheme)) res.fails.push(`at the end the tone is ${end.tone}, not ${tgt}'s ${wallTone(tgt, c.scheme)}`);
    if (c.warm) {
      res.notes.push(`WebGL ready at ${res.readyAt ?? "never"} ms, the canvas showed itself at ${res.shownAt ?? "never"} ms`);
      // The engine's "ready" is set by the canvas's first draw, so never shown is never ready. The
      // Desktop's own picture is there, so the canvas has to show itself.
      if (c.group === "Wa" && res.shownAt == null) res.fails.push(`the canvas never showed itself in ${Math.round(maxMs / 1000)} s (the Desktop's picture was there)`);
    }
    const low = rows.filter((r) => r.cr < AA);
    if (low.length) res.fails.push(`${low.length} frame(s) under ${AA}:1, from ${low[0].t} to ${low.at(-1).t} ms`);
    const wrong = rows.filter((r) => r.painted !== "?" && r.tone !== wallTone(r.painted, c.scheme));
    res.wrongTone = wrong.length;
    res.doneAt = doneAt == null ? null : Math.round(doneAt);
    res.rows = rows;
    res.result = res.fails.length ? "FAIL" : "ok";
  } catch (e) {
    res.result = "ERROR";
    res.fails.push(e.message.split("\n")[0]);
  } finally {
    await ctx.close();
  }
  return res;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const all = cases();
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const results = new Array(all.length);
  let next = 0;
  const worker = async () => {
    while (next < all.length) {
      const i = next++;
      const t = Date.now();
      const r = await runCase(browser, all[i]);
      r.seconds = Math.round((Date.now() - t) / 1000);
      results[i] = r;
      const w = r.worst;
      console.log(`${r.result.padEnd(5)} ${r.label}: ${w ? `lowest ${w.cr.toFixed(2)}:1 at ${w.t} ms (tone ${w.tone}, painted ${w.painted}, ${Math.round(w.share * 100)}% of the new picture)` : "no frame measured"}, ${r.frames} frames, ${r.seconds} s`);
      for (const f of r.fails) console.log(`      ${f}`);
      const slug = r.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      if (r.worstShot) {
        fs.writeFileSync(path.join(OUT, `${slug}.png`), r.worstShot);
        fs.writeFileSync(path.join(OUT, `${slug}-no-ink.png`), r.worstShotNoInk);
      }
      const json = { ...r };
      delete json.worstShot;
      delete json.worstShotNoInk;
      fs.writeFileSync(path.join(OUT, `${slug}.json`), JSON.stringify(json, null, 1));
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(JOBS, all.length) }, worker));
  } finally {
    await browser.close();
  }
  const by = (r) => r.result;
  console.log(`\n${results.filter((r) => by(r) === "ok").length} ok, ${results.filter((r) => by(r) === "FAIL").length} red, ${results.filter((r) => by(r) === "ERROR").length} errors, of ${results.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

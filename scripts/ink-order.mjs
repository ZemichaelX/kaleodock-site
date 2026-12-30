#!/usr/bin/env node
/**
 * Ink order (KD-505): the hero's text changes tone with the picture it is on, never ahead of it,
 * when a Scene's picture reaches the glass engine late.
 *
 * CI on 507e2c8 (390x844 dark, Desktop to Focus @400 ms) showed Focus's dark ink over Desktop's
 * night wallpaper for a frame, 1.05:1. The engine's copy of Focus came after the CSS layer's: the
 * engine kept the night picture and ran a fade that changes nothing (its painted values reached 1),
 * then the texture landed and the real fade restarted at 0, while the painted values still said 1
 * until the next paint. The CSS layer's fade ended in that frame, settleInk (lib/wallInk.ts) read
 * "painted whole", and the ink went ahead of the picture.
 *
 * Each case forces that order on purpose, on the page's own frame clock (contrast/helpers.js):
 * both copies of the new Scene's picture are held until the engine's meantime fade is painted
 * whole; the CSS layer's is let go first, so its fade is under way; then the engine's. At the moment its texture lands (the engine's crossfadeTo) the CSS
 * fade is ended there, before the canvas paints again. Then frame by frame to the end of the fade.
 * Fails when:
 * - right after the key, or at the texture, the engine's painted values are ahead of its fade
 *   (drawnMix > mix while a fade runs);
 * - in any frame the desk shows the new Scene's ink while less than half of its picture is painted;
 * - in any frame the headline reads under 4.5:1 (ink colour against the frame without the ink);
 * - after the fade the ink is not the new Scene's (late or never);
 * - the order was not set up (the engine did not wait, or the CSS fade was over before the
 *   texture; a moods desk not yet settled on its first Scene at the press): the case is set up again, three tries at most, each printed; after three it is an
 *   error, never a pass.
 *
 * KD-503 (CI on 507e2c8, 390 light, scroll y=1012): the Seven moods desk's dock took the new Scene's
 * ink at the switch, on the last Scene's wallpaper (its timer 2.62:1 on Game's dark brown, the new
 * wallpaper at 16%). Each "moods" case switches that desk between a dark and a light Scene in view
 * and reads every frame of the wallpaper's fade: fails when the dock wears the new ink while the new
 * wallpaper's layer is under half, when the dock's text reads under 4.5:1, or when the dock does not
 * end on the new ink. The desk is brought near and its code waited for before the first Scene is
 * pressed, so the case judges the desk once it is loaded; a desk that mounts late starts on its
 * own Scene, Game, and catches up (KD-616, after launch).
 *
 *   node scripts/ink-order.mjs [--base=URL | --serve[=port]] [--sizes=390x844,1440x900] [--only=hero,moods]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`));
const val = (n) => arg(n)?.split("=").slice(1).join("=");

const PROBE = fs.readFileSync(path.join(HERE, "contrast/probe.js"), "utf8");
const HELPERS = fs.readFileSync(path.join(HERE, "contrast/helpers.js"), "utf8");
const FR = 1000 / 60;
const AA = 4.5;

/** Switches whose wallpaper changes tone, so the ink changes with it. */
const CASES = [
  { scheme: "dark", key: "1", scene: "focus", name: "Desktop to Focus" },
  { scheme: "light", key: "2", scene: "game", name: "Desktop to Game" },
];
const SIZES = (val("sizes") || "390x844,1440x900").split(",");
/** The Seven moods desk: from one Scene to one of the other tone, both ways (light system, as on CI). */
const MOOD_CASES = [
  { scheme: "light", from: "2", fromTone: "dark", to: "1", name: "moods Game to Focus" },
  { scheme: "light", from: "1", fromTone: "light", to: "2", name: "moods Focus to Game" },
];
const ONLY = (val("only") || "hero,moods").split(",");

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
  throw new Error("ink-order: next start did not answer in 60 s");
}
function stopServer() {
  if (!server) return;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
  server = null;
}

const lum = ([r, g, b]) => {
  const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// KD-663: the hero is the light Four petals on a dark system too; these dark cases put on Four petals at night, as a visitor would.
const NIGHT_PICK = 'try{localStorage.setItem("kaleo:wallpaper-picks:v1",JSON.stringify({desktop:"desktop/four-petals-night"}))}catch(e){}';

async function runCase(browser, base, size, c) {
  const [w, h] = size.split("x").map(Number);
  const label = `${size} ${c.scheme}, ${c.name}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: c.scheme, reducedMotion: "no-preference" });
  await ctx.addInitScript({ content: (c.scheme === "dark" ? NIGHT_PICK : "") + PROBE + HELPERS });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  // Both copies of the new Scene's hero picture: the engine's (fetch) and the CSS layer's (image).
  const held = { fetch: [], image: [] };
  const open = { fetch: false, image: false };
  await page.route(new RegExp(`/wallpapers/scenes/${c.scene}/hero-`), (r) => {
    const kind = r.request().resourceType() === "fetch" ? "fetch" : "image";
    if (open[kind]) r.continue();
    else held[kind].push(r);
  });
  const letGo = async (kind) => {
    open[kind] = true;
    for (const r of held[kind].splice(0)) await r.continue();
  };
  const fails = [];
  try {
    await page.goto(base + "/?glassdebug&glassguard=off", { waitUntil: "load", timeout: 120000 });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.evaluate(() => window.__kdc.freeze());
    await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 1500, quiet: 500, max: 6000 });
    await page.evaluate(() => window.__kdc.scrollTo(0));
    await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 400, quiet: 300, max: 3000 });
    // A slow runner can take well over 10 s to show the hero's canvas (software GPU; 14 to 18 s
    // locally at 4x CPU, the same before and after KD-597): wait for it, up to 30 s more, before
    // judging the switch. A canvas that never shows is still an error, never a pass.
    const showing = () => page.evaluate(() => { const g = window.__kdGlass; return !!(g && g.effective === "webgl" && g.desktopShowing); });
    for (let i = 0, t = 0; i < 30 && t < 30000 && !(await showing()); i++)
      t += await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 1000, quiet: 300, max: 1000 });
    const ready = await page.evaluate(() => {
      const g = window.__kdGlass;
      return g && g.effective === "webgl" && g.desktopShowing ? null : `glass ${g?.effective ?? "missing"}, canvas showing ${!!g?.desktopShowing}`;
    });
    if (ready) throw new Error(`the hero's WebGL canvas is not what the page shows (${ready})`);

    // At the texture: the engine's state, and the CSS layer's fade ended right there (before the
    // canvas paints again), as when that fade's last frame comes right after the upload.
    await page.evaluate(() => {
      const g = window.__kdGlass;
      const orig = g.crossfadeTo.bind(g);
      window.__inkOrder = [];
      g.crossfadeTo = (wall) => {
        orig(wall);
        const anims = [...document.querySelectorAll("#top .wall-in")].flatMap((e) => e.getAnimations());
        window.__inkOrder.push({ wall, mix: g.mix, drawnMix: g.drawnMix, waiting: g.waitingFor, cssRunning: anims.some((a) => a.playState !== "finished") });
        anims.forEach((a) => a.finish());
      };
    });
    const state = () =>
      page.evaluate(() => {
        const g = window.__kdGlass;
        return { tone: document.querySelector("#top .desktop")?.getAttribute("data-tone"), mix: g.mix, drawnMix: g.drawnMix, share: g.drawnShare, waiting: g.waitingFor };
      });
    const before = await state();
    await page.evaluate((key) => {
      const K = window.__kdc;
      K.cap(true);
      K.thaw();
      const o = { key, code: `Digit${key}`, altKey: true, bubbles: true, cancelable: true };
      window.dispatchEvent(new KeyboardEvent("keydown", o));
      window.dispatchEvent(new KeyboardEvent("keyup", o));
      return K.runFor(0);
    }, c.key);
    const atKey = await state();
    if (atKey.mix < 1 && atKey.drawnMix > atKey.mix + 1e-3) fails.push(`right after the key the painted values are ahead of the fade: mix ${atKey.mix.toFixed(2)}, drawnMix ${atKey.drawnMix.toFixed(2)}`);
    const run = (ms) => page.evaluate((m) => window.__kdc.runFor(m), ms);
    // As on CI: the engine waits long enough for the fade it runs meanwhile (over the last picture,
    // changing nothing) to be painted whole.
    let waitedWhole = false;
    for (let i = 0; i < 90 && !waitedWhole; i++) {
      await run(FR);
      waitedWhole = await page.evaluate(() => window.__kdGlass.waitingFor != null && window.__kdGlass.drawnMix >= 1);
    }
    if (!waitedWhole) throw new Error("not set up: the engine did not wait for the held picture with its meantime fade painted whole");
    // The CSS layer's picture next: step until its fade is under way.
    await letGo("image");
    let cssUnderWay = false;
    for (let i = 0; i < 90 && !cssUnderWay; i++) {
      await page.waitForTimeout(40);
      await run(FR);
      cssUnderWay = await page.evaluate(() => [...document.querySelectorAll("#top .wall-in")].flatMap((e) => e.getAnimations()).some((a) => a.playState !== "finished" && (a.currentTime ?? 0) > 0));
    }
    // Then the engine's: step until its texture is in.
    await letGo("fetch");
    let landed = false;
    for (let i = 0; i < 150 && !landed; i++) {
      await page.waitForTimeout(40);
      await run(FR);
      landed = await page.evaluate(() => window.__inkOrder.length > 0);
    }
    const at = (await page.evaluate(() => window.__inkOrder))[0];
    if (!at) throw new Error("the engine's texture never landed (crossfadeTo was not called)");
    if (!cssUnderWay || !at.cssRunning) throw new Error(`not set up: the CSS layer's fade was ${cssUnderWay ? "over" : "not under way"} when the texture landed`);
    if (at.mix < 1 && at.drawnMix > at.mix + 1e-3) fails.push(`at the texture the painted values are ahead of the fade: mix ${at.mix.toFixed(2)}, drawnMix ${at.drawnMix.toFixed(2)}`);

    // Frame by frame to the end of the fade.
    const box = await page.evaluate(() => {
      const r = document.querySelector("#top h1").getBoundingClientRect();
      return { x: Math.max(0, Math.floor(r.x)), y: Math.max(0, Math.floor(r.y)), width: Math.ceil(r.width), height: Math.ceil(r.height) };
    });
    const pixels = (buf) =>
      page.evaluate(async (b64) => {
        const img = new Image();
        img.src = "data:image/png;base64," + b64;
        await img.decode();
        const cv = new OffscreenCanvas(img.width, img.height);
        const g = cv.getContext("2d");
        g.drawImage(img, 0, 0);
        return Array.from(g.getImageData(0, 0, img.width, img.height).data);
      }, buf.toString("base64"));
    const headline = async () => {
      const ink = (await page.evaluate(() => getComputedStyle(document.querySelector("#top h1")).color)).match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
      const A = await pixels(await page.screenshot({ clip: box }));
      await page.evaluate(() => window.__kdc.hideInk());
      const B = await pixels(await page.screenshot({ clip: box }));
      await page.evaluate(() => window.__kdc.showInk());
      // Where the ink is: pixels that change when it is hidden. None at all is no legible text.
      const rs = [];
      for (let k = 0; k < A.length; k += 4) {
        if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 60) rs.push(ratio(ink, [B[k], B[k + 1], B[k + 2]]));
      }
      if (rs.length < 20) return 1;
      rs.sort((p, q) => p - q);
      return rs[Math.floor(rs.length * 0.1)];
    };
    const newTone = before.tone === "dark" ? "light" : "dark";
    let lowest = Infinity;
    for (let f = 0; f <= 30; f++) {
      if (f) await run(FR);
      const s = await state();
      const cr = await headline();
      lowest = Math.min(lowest, cr);
      if (s.tone === newTone && s.share < 0.5) fails.push(`frame ${f} after the texture: the new ink (${newTone}) with ${Math.round(s.share * 100)}% of the new picture painted`);
      if (cr < AA) fails.push(`frame ${f} after the texture: the headline ${cr.toFixed(2)}:1 (tone ${s.tone}, ${Math.round(s.share * 100)}% of the new picture)`);
    }
    await run(600);
    const end = await state();
    if (end.tone !== newTone) fails.push(`after the fade the ink is ${end.tone}, not the new Scene's ${newTone}`);
    console.log(`${fails.length ? "FAIL" : "ok  "} ${label}: tone ${before.tone} to ${end.tone}, lowest headline ${lowest.toFixed(2)}:1`);
    for (const f of fails) console.log(`     ${f}`);
    return fails.length ? "fail" : "ok";
  } catch (e) {
    const msg = e.message.split("\n")[0];
    // Not set up (the forced order did not happen on this runner): the caller sets the case up again.
    if (msg.startsWith("not set up")) return { setup: msg, label };
    console.log(`ERROR ${label}: ${msg}`);
    return "error";
  } finally {
    await ctx.close();
  }
}

const pressKey = (page, key) =>
  page.evaluate((key) => {
    const K = window.__kdc;
    K.cap(true);
    K.thaw();
    const o = { key, code: `Digit${key}`, altKey: true, bubbles: true, cancelable: true };
    window.dispatchEvent(new KeyboardEvent("keydown", o));
    window.dispatchEvent(new KeyboardEvent("keyup", o));
    return K.runFor(0);
  }, key);

/** Ink against the frame without it, over a box: the 10th percentile of the ink's pixels (1 if none show). */
async function twoShot(page, box, inkOf) {
  const pixels = (buf) =>
    page.evaluate(async (b64) => {
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const cv = new OffscreenCanvas(img.width, img.height);
      const g = cv.getContext("2d");
      g.drawImage(img, 0, 0);
      return Array.from(g.getImageData(0, 0, img.width, img.height).data);
    }, buf.toString("base64"));
  const ink = (await page.evaluate(inkOf)).match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
  const A = await pixels(await page.screenshot({ clip: box }));
  await page.evaluate(() => window.__kdc.hideInk());
  const B = await pixels(await page.screenshot({ clip: box }));
  await page.evaluate(() => window.__kdc.showInk());
  const rs = [];
  for (let k = 0; k < A.length; k += 4) {
    if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 60) rs.push(ratio(ink, [B[k], B[k + 1], B[k + 2]]));
  }
  if (rs.length < 20) return 1;
  rs.sort((p, q) => p - q);
  return rs[Math.floor(rs.length * 0.1)];
}

async function runMoods(browser, base, size, c) {
  const [w, h] = size.split("x").map(Number);
  const label = `${size} ${c.scheme}, ${c.name}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: c.scheme, reducedMotion: "no-preference" });
  await ctx.addInitScript({ content: PROBE + HELPERS });
  const page = await ctx.newPage();
  const fails = [];
  try {
    await page.goto(base + "/?glassdebug&glassguard=off", { waitUntil: "load", timeout: 120000 });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.evaluate(() => window.__kdc.freeze());
    await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 1500, quiet: 500, max: 6000 });
    // The desk in view, its dock whole on screen, and its code loaded (it loads only as it nears the
    // screen) before the first Scene is pressed: the case judges the desk once it is there. A desk
    // that mounts late starts on its own Scene and catches up; that late start is KD-616's.
    const toDesk = () =>
      page.evaluate(() => {
        const f = document.querySelector(".md-frame");
        const r = f.getBoundingClientRect();
        return window.__kdc.scrollTo(Math.max(0, scrollY + r.bottom - innerHeight + 24));
      });
    await toDesk();
    let loaded = 0;
    for (let i = 0; i < 20 && !(await page.evaluate(() => !!document.querySelector(".md-desk .kd-face[data-tone]"))); i++)
      loaded += await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 300, quiet: 200, max: 2000 });
    if (!(await page.evaluate(() => !!document.querySelector(".md-desk .kd-face[data-tone]"))))
      throw new Error(`not set up: the desk's code was not loaded after ${loaded} ms near it`);
    await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 1000, quiet: 500, max: 6000 });
    await pressKey(page, c.from);
    // Then settled on the first Scene.
    await toDesk();
    const waited = await page.evaluate((a) => window.__kdc.runUntilQuiet(a), { min: 1500, quiet: 500, max: 8000 });
    const look = () =>
      page.evaluate(() => {
        const desk = document.querySelector(".md-desk");
        const dock = desk?.querySelector(".kd-face[data-tone], [data-tone].kdock, .kdock [data-tone]") ?? desk?.querySelector("[data-g='apps']")?.closest("[data-tone]");
        const layers = desk ? [...desk.querySelector(":scope > .isolate")?.children ?? []] : [];
        const r = dock?.getBoundingClientRect();
        return {
          deskTone: desk?.getAttribute("data-tone") ?? null,
          dockTone: dock?.getAttribute("data-tone") ?? null,
          newest: layers.length ? Number(getComputedStyle(layers[layers.length - 1]).opacity) : null,
          layers: layers.length,
          box: r && r.width ? { x: Math.max(0, Math.floor(r.x)), y: Math.max(0, Math.floor(r.y)), width: Math.ceil(r.width), height: Math.ceil(Math.min(r.height, innerHeight - r.y)) } : null,
        };
      });
    const before = await look();
    if (!before.dockTone || !before.box) throw new Error("the moods desk's dock is not on screen");
    // The desk (held while off screen, LiveScope) must have caught up with the first Scene, its dock
    // in that Scene's ink, before the press; else the case would measure a switch it did not make.
    if (before.deskTone !== c.fromTone || before.dockTone !== c.fromTone || before.layers !== 1)
      throw new Error(`not set up: the desk was not settled on the first Scene before the press (desk ${before.deskTone}, dock ${before.dockTone}, ${before.layers} layers, after ${waited} ms of settling)`);
    await pressKey(page, c.to);
    const inkOf = () => {
      const desk = document.querySelector(".md-desk");
      const t = [...desk.querySelectorAll(".t-dock, .t-caption, span")].find((e) => e.textContent.trim() && e.getBoundingClientRect().width > 0 && e.closest("[data-tone]") && e.closest("[data-g]"));
      return getComputedStyle(t ?? desk).color;
    };
    let lowest = Infinity;
    let sawFade = false;
    let newTone = null;
    for (let f = 0; f <= 45; f++) {
      if (f) await page.evaluate((m) => window.__kdc.runFor(m), FR);
      const s = await look();
      if (s.layers > 1) sawFade = true;
      if (s.dockTone !== before.dockTone) newTone = s.dockTone;
      const cr = await twoShot(page, s.box ?? before.box, inkOf);
      lowest = Math.min(lowest, cr);
      if (s.dockTone !== before.dockTone && s.newest != null && s.layers > 1 && s.newest < 0.5) fails.push(`frame ${f}: the dock wears the new ink (${s.dockTone}) with the new wallpaper at ${Math.round(s.newest * 100)}%`);
      if (cr < AA) fails.push(`frame ${f}: the dock's text ${cr.toFixed(2)}:1 (dock ${s.dockTone}, new wallpaper ${s.newest == null ? "-" : Math.round(s.newest * 100) + "%"})`);
    }
    await page.evaluate((m) => window.__kdc.runFor(m), 1200);
    const end = await look();
    if (!sawFade) throw new Error("not set up: no crossfade of the desk's wallpaper was seen");
    if (end.dockTone === before.dockTone) fails.push(`after the fade the dock is still ${end.dockTone} (late or never)`);
    console.log(`${fails.length ? "FAIL" : "ok  "} ${label}: dock ${before.dockTone} to ${end.dockTone}${newTone && newTone !== end.dockTone ? ` (via ${newTone})` : ""}, lowest ${lowest.toFixed(2)}:1`);
    for (const f of fails.slice(0, 12)) console.log(`     ${f}`);
    if (fails.length > 12) console.log(`     and ${fails.length - 12} more`);
    return fails.length ? "fail" : "ok";
  } catch (e) {
    const msg = e.message.split("\n")[0];
    // Not set up (the forced order did not happen on this runner): the caller sets the case up again.
    if (msg.startsWith("not set up")) return { setup: msg, label };
    console.log(`ERROR ${label}: ${msg}`);
    return "error";
  } finally {
    await ctx.close();
  }
}

/**
 * A case whose forced order did not happen (a slow runner: the CSS layer's fade ended before the
 * engine's texture landed) is set up again, three tries at most, each printed. After three it is
 * an ERROR and red, as before: never passed, never skipped. What a case measures and its limits
 * are the same on every try.
 */
const TRIES = 3;
async function tries(run) {
  for (let i = 1; ; i++) {
    const r = await run();
    if (typeof r === "string") return r;
    if (i < TRIES) {
      console.log(`     try ${i} of ${TRIES}, ${r.label}: ${r.setup}; setting it up again`);
      continue;
    }
    console.log(`ERROR ${r.label}: ${r.setup} (${TRIES} tries)`);
    return "error";
  }
}

async function main() {
  const base = arg("serve") ? await serve(Number(val("serve") || 3427)) : val("base") || "http://localhost:3000";
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const results = [];
  try {
    for (const size of SIZES) {
      if (ONLY.includes("hero")) for (const c of CASES) results.push(await tries(() => runCase(browser, base, size, c)));
      if (ONLY.includes("moods")) for (const c of MOOD_CASES) results.push(await tries(() => runMoods(browser, base, size, c)));
    }
  } finally {
    await browser.close();
    stopServer();
  }
  const bad = results.filter((r) => r !== "ok").length;
  console.log(`${results.length - bad} of ${results.length} cases passed`);
  process.exit(bad ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  stopServer();
  process.exit(1);
});

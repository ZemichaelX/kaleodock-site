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
 *   texture): such a case is an error, never a pass.
 *
 *   node scripts/ink-order.mjs [--base=URL | --serve[=port]] [--sizes=390x844,1440x900]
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

async function runCase(browser, base, size, c) {
  const [w, h] = size.split("x").map(Number);
  const label = `${size} ${c.scheme}, ${c.name}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: c.scheme, reducedMotion: "no-preference" });
  await ctx.addInitScript({ content: PROBE + HELPERS });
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
    console.log(`ERROR ${label}: ${e.message.split("\n")[0]}`);
    return "error";
  } finally {
    await ctx.close();
  }
}

async function main() {
  const base = arg("serve") ? await serve(Number(val("serve") || 3427)) : val("base") || "http://localhost:3000";
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const results = [];
  try {
    for (const size of SIZES) for (const c of CASES) results.push(await runCase(browser, base, size, c));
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

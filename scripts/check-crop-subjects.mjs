#!/usr/bin/env node
/**
 * Every Scene's subject is in every desktop crop (orchestrator, 25 Dec, after KD-340: Stream's
 * short hero showed a sliver of its discs at 1512 x 803 for a week, and nothing caught it).
 *
 *   node scripts/check-crop-subjects.mjs [--base=http://localhost:3000 | --serve[=port]] [--json=out.json]
 *
 * For each desktop size below it opens the home page, switches to each of the seven Scenes and
 * reads which hero crop the page really shows (the <img>'s currentSrc: hero-1280, -1440, -1536
 * or -1920). The subject's box in that file (SUBJECT in src/lib/wallCrop.ts) is mapped through the
 * hero's cover crop onto the screen: at least MIN_IN of it must be on screen, and what is on screen
 * must cover at least MIN_AREA of the screen. A crop with no
 * box for its Scene fails too, so a new crop can't go in unmeasured.
 *
 * It also lists, without failing, any UI box (the hero's text, form or buttons, chips, widgets,
 * Scene keys, hint, Island, dock) over the subject, for the round 25c rule "UI never sits on the
 * sculpture", which some 1440 and 1920 crops don't meet yet.
 *
 * KNOWN lists the pairs that miss today, each with its share on screen when it was listed; they are
 * reported, and fail again if the share drops. Take one out when its crop is fixed.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const MIN_IN = 0.9;
/**
 * And no sliver: what is on screen of it covers at least 0.8% of the screen (Stream's old short crop
 * showed 0.6%). The square crops' room is small: Focus's stones cover 0.9% at 768x1024 and 1024x768.
 */
const MIN_AREA = 0.008;

/**
 * Misses listed here are reported, not failed, while their share on screen stays at least what it was.
 * The three found when the check went in (Stream and Chill on tablets, 25 Dec) are fixed: they have
 * square crops of their own now, like Focus's.
 */
const KNOWN = {};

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
  throw new Error("check-crop-subjects: next start did not answer in 60 s");
}
const serveArg = process.argv.find((a) => a === "--serve" || a.startsWith("--serve="));
const BASE = (serveArg ? await serve(serveArg.split("=")[1] || 3418) : arg("base") || "http://localhost:3000").replace(/\/$/, "");

// The desktop sizes the hero's crops serve: the 1280 square (768 to 1279), the 1440 (16:10), the
// short 1536 (1280 to 1599 at 17:10 and wider) and the 1920 (from 1600).
// KD-355: the upright iPads (810x1080, 820x1180, 834x1194) and the landscape ones (1100x800, 1194x834, 1279x820) too.
const SIZES = ["768x1024", "810x1080", "820x1180", "834x1194", "1024x768", "1100x800", "1194x834", "1279x820", "1280x720", "1280x800", "1366x768", "1440x900", "1512x803", "1536x816", "1536x864", "1920x1080", "2560x1440"];
const SCENES = ["focus", "game", "stream", "chill", "night", "code", "create"];

// SUBJECT from wallCrop.ts, read as text (one line per wallpaper), so the check needs no build step.
const src = fs.readFileSync(path.join(ROOT, "src/lib/wallCrop.ts"), "utf8");
const SUBJECT = {};
for (const m of src.matchAll(/^ {2}"?([a-z-]+)"?: \{(.*)\},$/gm)) {
  SUBJECT[m[1]] = Object.fromEntries([...m[2].matchAll(/(\w+): \[([^\]]+)\]/g)].map((k) => [k[1], k[2].split(",").map(Number)]));
}
const KIND = { 1280: "hero1280", 1440: "hero1440", 1536: "hero1536", 1920: "hero1920" };

const fails = [];
const notes = [];
const rows = [];
const browser = await chromium.launch();
for (const size of SIZES) {
  const [w, h] = size.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "light", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?checkout=1`, { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(1500);
  for (const [i, scene] of SCENES.entries()) {
    await page.locator("#top .hk-keys button:visible").nth(i + 1).click();
    // The Scene's own file is on screen (decoded and shown) before it is read.
    await page.waitForFunction(
      (s) => [...document.querySelectorAll("#top img")].some((im) => im.currentSrc.includes(`/scenes/${s}/hero-`) && im.complete && getComputedStyle(im).opacity !== "0"),
      scene,
      { timeout: 30000 },
    ).catch(() => {});
    await page.waitForTimeout(400);
    const r = await page.evaluate((s) => {
      const box = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
      const img = [...document.querySelectorAll("#top img")].filter((im) => im.currentSrc.includes(`/scenes/${s}/hero-`)).pop();
      if (!img) return null;
      const ui = {};
      const sels = { text: "#top .hi-text", form: "#top .hi-card", buttons: "#top .hi-refund", chips: "#top .hero-intro .site-pill", widgets: "#top .kit-w", keys: "#top .hk-keys", hint: "#top .scene-hint", island: "#top .isl", dock: "#top .kdock" };
      for (const [k, sel] of Object.entries(sels)) {
        const els = [...document.querySelectorAll(sel)].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).visibility !== "hidden"; });
        if (els.length) ui[k] = els.map(box);
      }
      return { file: img.currentSrc.replace(/.*\/scenes\//, "").replace(/\?.*/, ""), imgBox: box(img), nat: [img.naturalWidth, img.naturalHeight], ui };
    }, scene);
    if (!r) {
      fails.push(`${size} ${scene}: no hero picture of the Scene on screen`);
      continue;
    }
    const crop = r.file.match(/hero-(\d+)-/)?.[1];
    const kind = KIND[crop];
    const sub = SUBJECT[scene]?.[kind];
    if (!sub) {
      fails.push(`${size} ${scene}: ${r.file} has no subject box (SUBJECT.${scene}.${kind} in src/lib/wallCrop.ts)`);
      continue;
    }
    // The file drawn as a centred cover over the hero's box.
    const [x0, y0, x1, y1] = r.imgBox;
    const [nw, nh] = r.nat;
    const s = Math.max((x1 - x0) / nw, (y1 - y0) / nh);
    const dw = nw * s, dh = nh * s, ox = x0 + (x1 - x0 - dw) / 2, oy = y0 + (y1 - y0 - dh) / 2;
    const sb = [ox + sub[0] * dw, oy + sub[1] * dh, ox + sub[2] * dw, oy + sub[3] * dh];
    const area = (b) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
    const meet = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
    const inside = area(meet(sb, [0, 0, w, h])) / area(sb);
    const under = [];
    for (const [k, bs] of Object.entries(r.ui)) {
      const covered = bs.reduce((n, b) => n + area(meet(sb, b)), 0) / area(sb);
      if (covered > 0.01) under.push(`${k} ${Math.round(covered * 100)}%`);
    }
    const share = area(meet(sb, [0, 0, w, h])) / (w * h);
    rows.push({ size, scene, file: r.file, inside: Math.round(inside * 1000) / 1000, share: Math.round(share * 10000) / 10000, under });
    if (share < MIN_AREA) fails.push(`${size} ${scene}: the subject covers ${(share * 100).toFixed(1)}% of the screen, a sliver (${r.file})`);
    const known = KNOWN[`${size} ${scene}`];
    if (inside < MIN_IN && known !== undefined && inside >= known - 0.01) notes.push(`${size} ${scene}: known, ${Math.round(inside * 100)}% of the subject on screen (${r.file})`);
    else if (inside < MIN_IN) fails.push(`${size} ${scene}: only ${Math.round(inside * 100)}% of the subject is on screen (${r.file})`);
    if (under.length) notes.push(`${size} ${scene} (${r.file}): UI over the subject: ${under.join(", ")}`);
  }
  await ctx.close();
}
await browser.close();
if (server) process.kill(-server.pid, "SIGTERM");

const out = arg("json");
if (out) fs.writeFileSync(out, JSON.stringify({ rows, fails, notes }, null, 1));
for (const n of notes) console.log(`note ${n}`);
console.log(`${rows.length} Scene and size pairs, ${fails.length} failing (subject at least ${MIN_IN * 100}% on screen, covering at least ${MIN_AREA * 100}% of it).`);
for (const f of fails) console.log(`FAIL ${f}`);
process.exit(fails.length ? 1 : 0);

#!/usr/bin/env node
/**
 * Every Scene's subject is in every desktop crop (orchestrator, 25 Dec, after KD-340: Stream's
 * short hero showed a sliver of its discs at 1512 x 803 for a week, and nothing caught it).
 *
 *   node scripts/check-crop-subjects.mjs [--base=http://localhost:3000 | --serve[=port]] [--json=out.json]
 *
 * For each desktop size below, before launch and after, it opens the home page, switches to each
 * of the seven Scenes (and to the Desktop, in Light and Dark) and
 * reads which hero crop the page really shows (the <img>'s currentSrc: hero-1280, -1440, -1536
 * or -1920). The subject's box in that file (SUBJECT in src/lib/wallCrop.ts) is mapped through the
 * hero's cover crop onto the screen: at least MIN_IN of it must be on screen, and what is on screen
 * must cover at least MIN_AREA of the screen. A crop with no
 * box for its Scene fails too, so a new crop can't go in unmeasured.
 *
 * It also lists any UI box (the hero's text, form or buttons, chips, widgets, Scene keys, hint,
 * Island, dock) over the subject, for the round 25c rule "UI never sits on the sculpture", and
 * fails when the text, form, buttons, chips or widgets cover more than MAX_UNDER of it (KD-391).
 * The Desktop's picture is checked too, in Light and Dark (KD-391).
 *
 * KNOWN lists the pairs that miss today, each with its share on screen when it was listed; they are
 * reported, and fail again if the share drops. Take one out when its crop is fixed.
 */
import fs from "node:fs";
import path from "node:path";
import { wearNight } from "./night-pick.mjs";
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
const KIND = { 1280: "hero1280", 1440: "hero1440", 1536: "hero1536", 1920: "hero1920", "4k": "hero4k" };
// KD-391: the Desktop's picture too (Four petals in Light, Four petals at night in Dark), not only the Scenes'.
const PLACES = {
  light: [...SCENES.map((s, i) => ({ id: s, key: i + 1, match: `/scenes/${s}/hero-` })), { id: "four-petals-light", key: 0, match: "/desktop/four-petals-light/hero-" }],
  dark: [{ id: "four-petals-dark", key: 0, match: "/desktop/four-petals-dark/hero-" }],
};
/**
 * KD-391 (round 25c, "UI never sits on the wallpaper's sculpture"): the hero's text, form, buttons,
 * chips and widgets may cover at most this share of a subject (1%, the share the check lists from:
 * a row of chips is thin, and crossing the petals at 820x1180 it covered 4.8% of their box). The Scenes hint, the keys, the Island
 * and the dock are listed only (the hint may lie over a sculpture, the orchestrator's ruling).
 */
const MAX_UNDER = 0.01;
const BLOCKING = ["text", "form", "buttons", "chips", "widgets"];
/**
 * The Scenes' crops that broke that rule when it began to fail (26 Dec): Game, Night, Code and Create
 * on tablets (no square crop yet), Stream and Chill at 1280x800 and 1440x900. Each is reported while
 * its share (percent) stays where it was, and fails when it grows; any pair not listed fails. Take one
 * out when its crop is fixed. The Desktop's two are in its short crop: at 1536x864 the text block's
 * box (the words end left of the petals, the paragraph's box reaches their corner), and at 1280x720
 * before launch the last chip, under the green petal on its light, not on the glass.
 */
const KNOWN_UNDER = {
  "768x1024 chill chips": 3,
  "768x1024 code chips": 5,
  "768x1024 code form": 26,
  "768x1024 create chips": 5,
  "768x1024 create form": 27,
  "768x1024 game chips": 3,
  "768x1024 game form": 16,
  "768x1024 game text": 13,
  "768x1024 night chips": 3,
  "768x1024 night form": 18,
  "768x1024 night text": 18,
  "768x1024 stream chips": 8,
  "768x1024/launched code buttons": 8,
  "768x1024/launched code chips": 3,
  "768x1024/launched create buttons": 10,
  "768x1024/launched create chips": 3,
  "768x1024/launched game buttons": 6,
  "768x1024/launched game chips": 2,
  "768x1024/launched game text": 13,
  "768x1024/launched night buttons": 6,
  "768x1024/launched night chips": 2,
  "768x1024/launched night text": 18,
  "810x1080 code chips": 5,
  "810x1080 code form": 23,
  "810x1080 create chips": 4,
  "810x1080 create form": 24,
  "810x1080 game chips": 3,
  "810x1080 game form": 14,
  "810x1080 game text": 12,
  "810x1080 night chips": 3,
  "810x1080 night form": 15,
  "810x1080 night text": 17,
  "810x1080 stream chips": 1,
  "810x1080/launched code buttons": 7,
  "810x1080/launched code chips": 3,
  "810x1080/launched create buttons": 9,
  "810x1080/launched create chips": 3,
  "810x1080/launched game buttons": 5,
  "810x1080/launched game chips": 2,
  "810x1080/launched game text": 12,
  "810x1080/launched night buttons": 5,
  "810x1080/launched night chips": 2,
  "810x1080/launched night text": 17,
  "820x1180 code chips": 4,
  "820x1180 code form": 20,
  "820x1180 create chips": 4,
  "820x1180 create form": 21,
  "820x1180 game chips": 2,
  "820x1180 game form": 12,
  "820x1180 game text": 12,
  "820x1180 night chips": 3,
  "820x1180 night form": 13,
  "820x1180 night text": 15,
  "820x1180/launched code buttons": 7,
  "820x1180/launched code chips": 2,
  "820x1180/launched create buttons": 8,
  "820x1180/launched create chips": 3,
  "820x1180/launched game buttons": 4,
  "820x1180/launched game chips": 2,
  "820x1180/launched game text": 12,
  "820x1180/launched night buttons": 4,
  "820x1180/launched night chips": 2,
  "820x1180/launched night text": 15,
  "834x1194 code chips": 4,
  "834x1194 code form": 19,
  "834x1194 create chips": 4,
  "834x1194 create form": 20,
  "834x1194 game chips": 2,
  "834x1194 game form": 12,
  "834x1194 game text": 12,
  "834x1194 night chips": 2,
  "834x1194 night form": 12,
  "834x1194 night text": 15,
  "834x1194/launched code buttons": 6,
  "834x1194/launched code chips": 2,
  "834x1194/launched create buttons": 7,
  "834x1194/launched create chips": 3,
  "834x1194/launched game buttons": 4,
  "834x1194/launched game chips": 1,
  "834x1194/launched game text": 12,
  "834x1194/launched night buttons": 4,
  "834x1194/launched night chips": 2,
  "834x1194/launched night text": 15,
  "1024x768 code chips": 6,
  "1024x768 code form": 20,
  "1024x768 create chips": 5,
  "1024x768 create form": 25,
  "1024x768 game chips": 3,
  "1024x768 game form": 13,
  "1024x768 game text": 10,
  "1024x768 night chips": 4,
  "1024x768 night form": 13,
  "1024x768 night text": 14,
  "1024x768/launched code buttons": 5,
  "1024x768/launched code chips": 2,
  "1024x768/launched code widgets": 14,
  "1024x768/launched create buttons": 8,
  "1024x768/launched create chips": 3,
  "1024x768/launched create widgets": 12,
  "1024x768/launched game buttons": 3,
  "1024x768/launched game chips": 1,
  "1024x768/launched game text": 10,
  "1024x768/launched game widgets": 23,
  "1024x768/launched night buttons": 3,
  "1024x768/launched night chips": 1,
  "1024x768/launched night text": 14,
  "1024x768/launched night widgets": 31,
  "1100x800 code chips": 4,
  "1100x800 code form": 14,
  "1100x800 code widgets": 9,
  "1100x800 create chips": 5,
  "1100x800 create form": 20,
  "1100x800 create widgets": 8,
  "1100x800 game chips": 3,
  "1100x800 game form": 9,
  "1100x800 game text": 8,
  "1100x800 game widgets": 18,
  "1100x800 night chips": 3,
  "1100x800 night form": 9,
  "1100x800 night text": 10,
  "1100x800 night widgets": 25,
  "1100x800/launched code buttons": 2,
  "1100x800/launched code chips": 1,
  "1100x800/launched code widgets": 9,
  "1100x800/launched create buttons": 6,
  "1100x800/launched create chips": 2,
  "1100x800/launched create widgets": 8,
  "1100x800/launched game buttons": 2,
  "1100x800/launched game text": 8,
  "1100x800/launched game widgets": 18,
  "1100x800/launched night buttons": 1,
  "1100x800/launched night text": 10,
  "1100x800/launched night widgets": 25,
  "1194x834 code chips": 3,
  "1194x834 code form": 7,
  "1194x834 code widgets": 4,
  "1194x834 create chips": 4,
  "1194x834 create form": 14,
  "1194x834 create widgets": 4,
  "1194x834 game chips": 2,
  "1194x834 game form": 5,
  "1194x834 game text": 5,
  "1194x834 game widgets": 12,
  "1194x834 night chips": 2,
  "1194x834 night form": 4,
  "1194x834 night text": 7,
  "1194x834 night widgets": 18,
  "1194x834/launched code widgets": 4,
  "1194x834/launched create buttons": 4,
  "1194x834/launched create chips": 2,
  "1194x834/launched create widgets": 4,
  "1194x834/launched game text": 5,
  "1194x834/launched game widgets": 12,
  "1194x834/launched night text": 7,
  "1194x834/launched night widgets": 18,
  "1279x820 code chips": 2,
  "1279x820 create chips": 3,
  "1279x820 create form": 10,
  "1279x820 game chips": 2,
  "1279x820 game form": 1,
  "1279x820 game text": 4,
  "1279x820 game widgets": 8,
  "1279x820 night chips": 2,
  "1279x820 night text": 4,
  "1279x820 night widgets": 12,
  "1279x820/launched create buttons": 2,
  "1279x820/launched create chips": 1,
  "1279x820/launched game text": 4,
  "1279x820/launched game widgets": 8,
  "1279x820/launched night text": 4,
  "1279x820/launched night widgets": 12,
  "1280x720 four-petals-dark chips": 2,
  "1280x720 four-petals-light chips": 2,
  "1280x720 game chips": 2,
  "1280x720 stream widgets": 4,
  "1280x720/launched stream widgets": 4,
  "1280x800 chill widgets": 22,
  "1280x800 code chips": 3,
  "1280x800 create chips": 3,
  "1280x800 create form": 10,
  "1280x800 create text": 1,
  "1280x800 focus chips": 5,
  "1280x800 focus form": 10,
  "1280x800 game chips": 2,
  "1280x800 game form": 1,
  "1280x800 game text": 4,
  "1280x800 game widgets": 7,
  "1280x800 night chips": 2,
  "1280x800 night text": 4,
  "1280x800 night widgets": 12,
  "1280x800 stream widgets": 12,
  "1280x800/launched chill widgets": 22,
  "1280x800/launched create buttons": 2,
  "1280x800/launched create text": 1,
  "1280x800/launched game text": 4,
  "1280x800/launched game widgets": 7,
  "1280x800/launched night text": 4,
  "1280x800/launched night widgets": 12,
  "1280x800/launched stream widgets": 12,
  "1440x900 chill widgets": 13,
  "1440x900 create chips": 2,
  "1440x900 create form": 3,
  "1440x900 create text": 2,
  "1440x900 focus chips": 3,
  "1440x900 game text": 4,
  "1440x900 game widgets": 2,
  "1440x900 night text": 5,
  "1440x900 night widgets": 5,
  "1440x900 stream widgets": 6,
  "1440x900/launched chill widgets": 13,
  "1440x900/launched create text": 2,
  "1440x900/launched game text": 4,
  "1440x900/launched game widgets": 2,
  "1440x900/launched night text": 5,
  "1440x900/launched night widgets": 5,
  "1440x900/launched stream widgets": 6,
  "1536x864 four-petals-dark text": 2,
  "1536x864 four-petals-light text": 2,
  "1536x864 game text": 1,
  "1536x864/launched four-petals-dark text": 2,
  "1536x864/launched four-petals-light text": 2,
  "1536x864/launched game text": 1,
  "1920x1080 game text": 2,
  "1920x1080 night text": 2,
  "1920x1080/launched game text": 2,
  "1920x1080/launched night text": 2,
  "2560x1440 game text": 3,
  "2560x1440 night text": 3,
  "2560x1440 night widgets": 3,
  "2560x1440/launched game text": 3,
  "2560x1440/launched night text": 3,
  "2560x1440/launched night widgets": 3,
};

const fails = [];
const notes = [];
const rows = [];
const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
// KD-391: before launch and after (?checkout=1): the hero's layout differs (the email card, or the
// Download and Buy buttons), and the chips sat on the Desktop's petals only before launch.
for (const vp of SIZES) for (const launched of [false, true]) for (const scheme of ["light", "dark"]) {
  const size = launched ? `${vp}/launched` : vp;
  const [w, h] = vp.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: "reduce" });
  if (scheme === "dark") await wearNight(ctx, BASE); // KD-663
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${launched ? "?checkout=1" : ""}`, { waitUntil: "load", timeout: 120000 });
  // The boxes are read in the site's own fonts (Funnel Sans and Funnel Display), never in their
  // fallback: in CI the first read came before they were in use, and the wider fallback text pushed
  // the chips 37 px further right at 768x1024, onto the petals (13 failing pairs that a visitor sees
  // for a moment at most). document.fonts.status says "loaded" even when a face failed, so each
  // Funnel face's own status is what is waited for.
  const fontsIn = await page.waitForFunction(
    () => {
      const faces = [...document.fonts].filter((f) => /Funnel/.test(f.family) && !/Fallback/.test(f.family));
      return faces.length > 0 && faces.some((f) => /Sans/.test(f.family) && f.status === "loaded") && faces.some((f) => /Display/.test(f.family) && f.status === "loaded");
    },
    null,
    { timeout: 20000 },
  ).then(() => true, () => false);
  if (!fontsIn) {
    fails.push(`${size} (${scheme}): the site's fonts (Funnel Sans and Funnel Display) did not load within 20 s, so nothing was measured in them`);
    await ctx.close();
    continue;
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  for (const { id: scene, key, match } of PLACES[scheme]) {
    await page.locator("#top .hk-keys button:visible").nth(key).click();
    // The Scene's own file is on screen (decoded and shown) before it is read.
    await page.waitForFunction(
      (m) => document.documentElement.style.getPropertyValue("--boot-pick").includes(m) || [...document.querySelectorAll("#top img")].some((im) => im.currentSrc.includes(m) && im.complete && getComputedStyle(im).opacity !== "0"),
      match,
      { timeout: 30000 },
    ).catch(() => {});
    await page.waitForTimeout(400);
    const r = await page.evaluate(async (m) => {
      const box = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
      let img = [...document.querySelectorAll("#top img")].filter((im) => im.currentSrc.includes(m)).pop();
      let imgBox = img && box(img);
      if (!img) {
        // A saved Desktop pick is the first layer's background (globals.css, html[data-boot-pick]), drawn as the same centred cover.
        const url = document.documentElement.style.getPropertyValue("--boot-pick").match(/url\("([^"]+)"\)/)?.[1];
        const layer = document.querySelector("#top .wall-first");
        if (!url?.includes(m) || !layer) return null;
        img = new Image();
        img.src = url;
        await img.decode();
        Object.defineProperty(img, "currentSrc", { value: url });
        imgBox = box(layer);
      }
      const ui = {};
      const sels = { text: "#top .hi-text", form: "#top .hi-card", buttons: "#top .hi-refund", chips: "#top .hero-intro .site-pill", widgets: "#top .kit-w", keys: "#top .hk-keys", hint: "#top .scene-hint", island: "#top .isl", dock: "#top .kdock" };
      for (const [k, sel] of Object.entries(sels)) {
        const els = [...document.querySelectorAll(sel)].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).visibility !== "hidden"; });
        if (els.length) ui[k] = els.map(box);
      }
      return { file: img.currentSrc.replace(/.*\/(scenes|desktop)\//, "").replace(/\?.*/, ""), imgBox, nat: [img.naturalWidth, img.naturalHeight], ui };
    }, match);
    if (!r) {
      fails.push(`${size} ${scene}: no hero picture of the Scene on screen`);
      continue;
    }
    const crop = r.file.match(/hero-(\d+|4k)-/)?.[1];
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
      if (BLOCKING.includes(k) && covered > MAX_UNDER) {
        const was = KNOWN_UNDER[`${size} ${scene} ${k}`];
        if (was !== undefined && Math.round(covered * 100) <= was + 1) notes.push(`${size} ${scene}: known, the hero's ${k} covers ${Math.round(covered * 100)}% of the subject (${r.file})`);
        else fails.push(`${size} ${scene}: the hero's ${k} covers ${Math.round(covered * 100)}% of the subject (${r.file})${was !== undefined ? `, more than the ${was}% listed` : ""}; UI never sits on the sculpture, re-crop`);
      }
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
console.log(`${rows.length} picture and size pairs (the Scenes, and the Desktop in Light and Dark), ${fails.length} failing (subject at least ${MIN_IN * 100}% on screen, covering at least ${MIN_AREA * 100}% of it, and under the hero's text, form, buttons, chips and widgets at most ${MAX_UNDER * 100}%).`);
for (const f of fails) console.log(`FAIL ${f}`);
process.exit(fails.length ? 1 : 0);

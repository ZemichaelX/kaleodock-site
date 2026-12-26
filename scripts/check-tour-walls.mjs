#!/usr/bin/env node
/**
 * Round 32 (owner): the Try it desk shows each Scene's own wallpaper. For every Scene key, at
 * desktop and phone sizes, pressed one at a time and in quick runs (a key pressed while the last
 * crossfade is still running), the desk must settle on exactly one wallpaper layer, fully shown,
 * from that Scene's own folder: the tour crop (tour-<w>) from 640 wide for the seven Scenes, the
 * phone crop below, the Desktop's own picture for Alt + 0.
 *
 *   node scripts/check-tour-walls.mjs [--base=http://localhost:3412 | --serve[=port]]
 *
 * Exits 1 on any miss. Reads the Scene to wallpaper map from the app (src/lib/scenes.ts and
 * src/lib/wallFiles.ts), so a new Scene or wallpaper needs no edit here.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// As the contrast runner: Playwright from the project or a global install (NODE_PATH).
const { chromium } = createRequire(import.meta.url)("playwright");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`));
const val = (n) => arg(n)?.split("=")[1];

// Scene key -> its wallpaper's folder.
const scenesTs = fs.readFileSync(path.join(ROOT, "src/lib/scenes.ts"), "utf8");
const filesTs = fs.readFileSync(path.join(ROOT, "src/lib/wallFiles.ts"), "utf8");
const DIR = Object.fromEntries([...filesTs.matchAll(/^ {2}"([a-z0-9-]+)": \{"dir":"([^"]+)"/gm)].map((m) => [m[1], m[2]]));
const KEY = {};
for (const m of scenesTs.matchAll(/id: "([a-z]+)",[\s\S]*?key: (\d+),[\s\S]*?image: "([a-z0-9-]+)"/g)) {
  if (KEY[m[2]] || !DIR[m[3]]) continue;
  KEY[m[2]] = { scene: m[1], dir: DIR[m[3]] };
}
if (Object.keys(KEY).length < 8) throw new Error(`check-tour-walls: found ${Object.keys(KEY).length} Scene keys in scenes.ts, expected 8`);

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
  throw new Error("check-tour-walls: next start did not answer in 60 s");
}

/** The desk's wallpaper layers still in the page: file path and the layer's opacity. */
const layers = () =>
  [...document.querySelectorAll("#try img")]
    .filter((i) => /\/(tour|desk|wall|deskphone)-\d+\./.test(i.currentSrc || i.src))
    .map((i) => {
      let o = 1;
      for (let e = i; e && e.id !== "try"; e = e.parentElement) o *= +getComputedStyle(e).opacity;
      return { src: new URL(i.currentSrc || i.src).pathname, opacity: Math.round(o * 100) / 100 };
    });

const base = arg("serve") ? await serve(val("serve") || 3417) : val("base") || "http://localhost:3412";
const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
const misses = [];
let checks = 0;
try {
  for (const [w, h] of [[1536, 816], [1920, 1080], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.locator("#try").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    // One at a time, then quick runs (each key pressed 120 ms after the last).
    const runs = [...Object.keys(KEY).map((k) => [k]), ["2", "6", "0"], ["3", "2"], ["7", "1", "6", "2"]];
    // Phones have no Desktop key: pressing the lit key goes back to the Desktop (parts.tsx SceneKeys).
    const phone = w < 640;
    const lit = () => page.evaluate(() => document.querySelector('#try [data-demo^="skey-"][aria-pressed="true"]')?.getAttribute("data-demo")?.slice(5) ?? "0");
    for (const run of runs) {
      let k = await lit();
      for (const key of run) {
        const cur = k;
        if (phone && key === "0") {
          if (cur !== "0") await page.locator(`#try [data-demo="skey-${cur}"]`).first().click();
          k = "0";
        } else {
          await page.locator(`#try [data-demo="skey-${key}"]`).first().click();
          k = phone && cur === key ? "0" : key;
        }
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(1600);
      const got = await page.evaluate(layers);
      const want = KEY[k];
      const shown = got.filter((l) => l.opacity > 0.01);
      const crop = want.scene === "desktop" ? /\/(deskphone|desk|wall)-\d+\./ : w < 640 ? /\/deskphone-\d+\./ : /\/tour-\d+\./;
      checks++;
      const ok = shown.length === 1 && shown[0].opacity === 1 && shown[0].src.startsWith(want.dir + "/") && crop.test(shown[0].src);
      const line = `${w}x${h} keys ${run.join(",")} -> ${want.scene}: ${got.map((l) => `${l.src.replace("/wallpapers/", "")}@${l.opacity}`).join(" ") || "no wallpaper"}`;
      if (!ok) misses.push(line);
      console.log(`${ok ? "ok  " : "MISS"} ${line}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid, "SIGTERM");
}
console.log(`${checks} checks, ${misses.length} misses`);
process.exit(misses.length ? 1 : 0);

#!/usr/bin/env node
/**
 * KD-467: the Island and Control Center cards (section "The things you check all day", Everyday.tsx)
 * line up to the pixel from 1024 up. At 1920, 1440, 1366, 1280 and 1024 the two cards, their headings
 * and their pictures start at the same top, and the two pictures end at the same bottom with the same
 * corner radius. Below 1024 the cards stack in one column (768 and 390). Measured before: the pictures
 * started 8 px apart at 1280 to 1920 and 32 px apart at 1024, with radius 20 and 16.
 *
 *   node scripts/check-every-cards.mjs [--base=http://localhost:3000 | --serve[=port]]
 *
 * Exits 1 when any size is off by 1 px or more, or when nothing could be measured.
 */
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`));
const val = (n) => arg(n)?.split("=")[1];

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
  throw new Error("check-every-cards: next start did not answer in 60 s");
}

const BASE = (arg("serve") ? await serve(val("serve") || 3419) : val("base") || "http://localhost:3000").replace(/\/$/, "");
const SIDE = [1920, 1440, 1366, 1280, 1024];
const STACKED = [768, 390];

const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
const fails = [];
let measured = 0;
try {
  for (const w of [...SIDE, ...STACKED]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "load", timeout: 120000 });
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#everyday").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const box = (e) => {
        const b = e.getBoundingClientRect();
        return { top: b.top + scrollY, bottom: b.bottom + scrollY, left: b.left, right: b.right };
      };
      const cards = ["island", "control"].map((k) => document.querySelector(`#everyday [data-every-card="${k}"]`));
      if (cards.some((c) => !c)) return null;
      return cards.map((c) => {
        const pic = c.querySelector("[data-every-pic]");
        const head = c.querySelector("h3");
        return { card: box(c), head: head && box(head), pic: pic && box(pic), radius: pic && getComputedStyle(pic).borderTopLeftRadius };
      });
    });
    await ctx.close();
    if (!r || r.some((c) => !c.pic || !c.head)) {
      fails.push(`${w}: the two cards, their headings or pictures were not found in #everyday`);
      continue;
    }
    measured++;
    const [a, b] = r;
    const off = (x, y) => Math.abs(x - y) >= 1;
    if (SIDE.includes(w)) {
      const line = [];
      if (off(a.card.top, b.card.top)) line.push(`card tops ${a.card.top.toFixed(1)} and ${b.card.top.toFixed(1)}`);
      if (off(a.head.top, b.head.top)) line.push(`heading tops ${a.head.top.toFixed(1)} and ${b.head.top.toFixed(1)}`);
      if (off(a.pic.top, b.pic.top)) line.push(`picture tops ${a.pic.top.toFixed(1)} and ${b.pic.top.toFixed(1)}`);
      if (off(a.pic.bottom, b.pic.bottom)) line.push(`picture bottoms ${a.pic.bottom.toFixed(1)} and ${b.pic.bottom.toFixed(1)}`);
      if (off(a.card.bottom, b.card.bottom)) line.push(`card bottoms ${a.card.bottom.toFixed(1)} and ${b.card.bottom.toFixed(1)}`);
      if (a.radius !== b.radius) line.push(`picture radius ${a.radius} and ${b.radius}`);
      if (b.card.left <= a.card.right) line.push("the cards are not side by side");
      console.log(`${line.length ? "FAIL" : "ok  "} ${w}: Island picture ${a.pic.top.toFixed(1)} to ${a.pic.bottom.toFixed(1)}, Control Center ${b.pic.top.toFixed(1)} to ${b.pic.bottom.toFixed(1)}, radius ${a.radius}/${b.radius}`);
      if (line.length) fails.push(`${w}: ${line.join("; ")}`);
    } else {
      const stacked = b.pic.top >= a.pic.bottom;
      console.log(`${stacked ? "ok  " : "FAIL"} ${w}: one column (Control Center's picture starts at ${b.pic.top.toFixed(1)}, under the Island's at ${a.pic.bottom.toFixed(1)})`);
      if (!stacked) fails.push(`${w}: below 1024 the cards should stack in one column`);
    }
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid, "SIGTERM");
}
if (!measured) fails.push("nothing was measured");
console.log(`\n${measured} sizes measured, ${fails.length} failing.`);
for (const f of fails) console.log(`FAIL ${f}`);
process.exit(fails.length ? 1 : 0);

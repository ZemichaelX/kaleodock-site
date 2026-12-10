#!/usr/bin/env node
/**
 * Round 25, widget sizing: crops of the worst cases at deviceScaleFactor 2, for a person
 * to compare before and after. Usage:
 *   node docs/review/round-25/widget-sizing/crops.mjs [base] [prefix] [outDir]
 * Writes <outDir>/<prefix>-<name>.png (default outDir: this folder's crops/).
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:3418";
const PREFIX = process.argv[3] || "after";
const OUT = process.argv[4] || path.join(path.dirname(fileURLToPath(import.meta.url)), "crops");
fs.mkdirSync(OUT, { recursive: true });

const pad = 14;
async function shot(p, el, name) {
  if (!el || !(await el.isVisible())) return console.log("missing", name);
  await el.scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
  const b = await el.boundingBox();
  if (!b) return console.log("no box", name);
  await p.screenshot({ path: path.join(OUT, `${PREFIX}-${name}.png`), clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + 2 * pad, height: b.height + 2 * pad } });
  console.log("wrote", name);
}

async function walk(p, to = 16000) {
  for (let y = 0; y < to; y += 600) {
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.waitForTimeout(80);
  }
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
const p = await ctx.newPage();
await p.goto(`${BASE}/?nogl=1`, { waitUntil: "networkidle" });
await p.waitForTimeout(1500);
// The hero: the desk's widgets and the dock.
await shot(p, await p.$("#top .kit-w:has([data-widget='Focus timer'])"), "hero-focus-timer");
await shot(p, await p.$("#top .kdock-glass, #top .kdock"), "hero-dock");
await shot(p, await p.$("#top [data-dock-item='pomodoro'] .dock-chip"), "hero-dock-timer");
await walk(p);
// Seven moods: Stream (Network 84.2, Timer, Clock), Night (Keep awake, Battery, Weather L),
// Game (Battery), Code (Dev servers, CI) and Stream's dock (the live timer chip).
const key = async (n) => {
  const k = await p.$(`#scenes .md-key[title="${n}"]`);
  if (k) {
    await k.scrollIntoViewIfNeeded();
    await k.click();
    await p.waitForTimeout(1000);
  }
};
await key("Stream");
await shot(p, await p.$("#scenes section[aria-label='Network speed']"), "moods-stream-network-84.2");
await shot(p, await p.$("#scenes section[aria-label='Timer']"), "moods-stream-timer");
await shot(p, await p.$("#scenes .md-desk"), "moods-stream-desk");
await shot(p, await p.$("#scenes .dock-chip[data-chip='livetimer'], #scenes .dock-chip:has(.live-dot)"), "moods-stream-dock-live-timer");
await key("Night");
await shot(p, await p.$("#scenes section[aria-label='Keep awake']"), "moods-night-keep-awake");
await shot(p, await p.$("#scenes .md-desk"), "moods-night-desk");
await key("Game");
await shot(p, await p.$("#scenes .dock-chip[data-chip='fps'], #scenes .dock-chip:has([aria-label*='frames'])"), "moods-game-dock-fps");
await key("Code");
await shot(p, await p.$("#scenes section[aria-label='Dev servers']"), "moods-code-dev-servers");
await key("Create");
await shot(p, await p.$("#scenes section[aria-label='Focus timer']"), "moods-create-focus-timer");
await shot(p, await p.$("#compare section[aria-label='CPU']"), "before-after-cpu");
await shot(p, await p.$("#everyday section[aria-label='Keep awake']"), "everyday-keep-awake");
await shot(p, await p.$("#everyday section[aria-label='Timer, Pasta']"), "everyday-timer");
await shot(p, await p.$("#try section[aria-label='Calendar, today']"), "try-calendar");
await shot(p, await p.$("#widgets section[aria-label='Now playing']"), "teaser-now-playing");
await p.goto(`${BASE}/thanks?nogl=1`, { waitUntil: "networkidle" });
await p.waitForTimeout(800);
await shot(p, await p.$(".thx-dock"), "thanks-dock");
await browser.close();

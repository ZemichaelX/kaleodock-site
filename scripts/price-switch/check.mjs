#!/usr/bin/env node
/**
 * KD-183: after the price switch (LAUNCH_AT plus the launch window, src/lib/pricing.ts) every page's
 * share image says the price of now. LAUNCH_AT is set at build time (next.config.ts, env), so this
 * runs on a build made with LAUNCH_AT in the environment, and is given the same value. The server
 * runs with a clock this script moves (clock.cjs, Date.now in the server process):
 * 1. to an hour before the switch: each route regenerates (its 30-minute revalidate has long run
 *    out), so its modules load and its metadata is worked out at the launch price: og:image and
 *    twitter:image must be /og/launch.png;
 * 2. to an hour after the switch, in the same server process: each route regenerates again, and
 *    both images must be /og/regular.png.
 *
 *   LAUNCH_AT=2030-01-01T15:00:00Z npm run build
 *   LAUNCH_AT=2030-01-01T15:00:00Z node scripts/price-switch/check.mjs [--port=3431]
 * Exits 1 when a route keeps the launch image after the switch.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const port = Number(process.argv.find((a) => a.startsWith("--port="))?.split("=")[1] || 3431);
const base = `http://localhost:${port}`;
const ROUTES = ["/", "/download", "/docs", "/docs/uninstall", "/terms", "/refund", "/privacy", "/changelog", "/widgets", "/wallpapers", "/thanks", "/roadmap"];
const MIN = 60_000;

const clockFile = path.join(os.tmpdir(), `kd-clock-${process.pid}`);
fs.writeFileSync(clockFile, "0");
const switchAt = Date.parse(process.env.LAUNCH_AT || "") + 14 * 24 * 60 * MIN;
if (!Number.isFinite(switchAt)) {
  console.log("LAUNCH_AT is not set: give the value the build was made with.");
  process.exit(1);
}
const server = spawn("npx", ["next", "start", "-p", String(port)], {
  cwd: ROOT,
  stdio: "ignore",
  detached: true,
  env: { ...process.env, KD_CLOCK_FILE: clockFile, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --require ${path.join(ROOT, "scripts/price-switch/clock.cjs")}`.trim() },
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {}
  fs.rmSync(clockFile, { force: true });
};

async function ready() {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(base + "/robots.txt")).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("next start did not answer in 60 s");
}

const images = async (route) => {
  const html = await (await fetch(base + route, { headers: { "cache-control": "no-cache" } })).text();
  const og = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1] ?? null;
  const tw = /<meta name="twitter:image" content="([^"]+)"/.exec(html)?.[1] ?? null;
  return { og: og && new URL(og, base).pathname, tw: tw && new URL(tw, base).pathname };
};

/** Each route regenerated at the clock as it is: a stale page is served once while it renders again. */
async function regenerate() {
  for (const r of ROUTES) await images(r);
  await new Promise((r) => setTimeout(r, 4000));
  for (const r of ROUTES) await images(r);
  await new Promise((r) => setTimeout(r, 1500));
}

const fails = [];
try {
  await ready();
  // The server's clock and the price it gives (the checkout's own answer).
  const price = async () => (await (await fetch(base + "/api/checkout/price")).json().catch(() => ({})))?.price?.kind ?? "?";
  fs.writeFileSync(clockFile, String(switchAt - 60 * MIN - Date.now()));
  await new Promise((r) => setTimeout(r, 300));
  await regenerate();
  console.log(`An hour before the switch: the checkout's price is ${await price()}.`);
  for (const r of ROUTES) {
    const i = await images(r);
    if (i.og !== "/og/launch.png" || i.tw !== "/og/launch.png") fails.push(`${r} before the switch: og:image ${i.og}, twitter:image ${i.tw} (expected /og/launch.png)`);
  }
  fs.writeFileSync(clockFile, String(switchAt + 60 * MIN - Date.now()));
  await new Promise((r) => setTimeout(r, 300));
  await regenerate();
  console.log(`An hour after the switch: the checkout's price is ${await price()}.`);
  for (const r of ROUTES) {
    const i = await images(r);
    const ok = i.og === "/og/regular.png" && i.tw === "/og/regular.png";
    console.log(`${ok ? "ok  " : "FAIL"} ${r.padEnd(18)} after the switch: og ${i.og}, twitter ${i.tw}`);
    if (!ok) fails.push(`${r} after the switch: og:image ${i.og}, twitter:image ${i.tw} (expected /og/regular.png)`);
  }
} catch (e) {
  fails.push(`error: ${e.message}`);
} finally {
  stop();
}
for (const f of fails) console.log(`  ${f}`);
console.log(fails.length ? `\n${fails.length} problems: a share image says the old price.` : `\nEvery route's share image follows the price switch.`);
process.exit(fails.length ? 1 : 0);

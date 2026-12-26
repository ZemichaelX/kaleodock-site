/**
 * Link and asset check (overnight round, owner). Every page, before and after launch, at
 * 1440 (1x) and 390 (3x), scrolled so every section mounts. Fails on:
 *
 * - a broken link: an internal href that answers 4xx or 5xx, or a #fragment with no element
 *   of that id on its page (read from the rendered pages, so client-made sections count);
 * - a request the page makes (image, font, script, style) that answers 4xx or 5xx;
 * - an <img> without an alt attribute (alt="" is fine: the image is then decoration);
 * - an image far larger than it is shown: more than 2.5x the pixels its box needs at that
 *   screen's density, and over 60 KB (a wallpaper served at sensible sizes and formats);
 * - a raster image over 40 KB served as PNG or JPEG where the page could have AVIF or WebP
 *   (photos and wallpapers; logos and icons are SVG or small);
 * - an image response over 900 KB.
 *
 * External links are listed (the checker may run without outside network) and checked for a
 * well-formed https URL only.
 *
 *   node scripts/links/run.mjs --serve[=port] | --base=http://localhost:3000 [--route=/,/widgets]
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverRoutes } from "../contrast/routes.mjs";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const flag = (k) => {
  const a = args.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes("=") ? a.slice(a.indexOf("=") + 1) : true;
};
const { chromium } = require("playwright");

const LIMITS = { oversize: 2.5, oversizeMinKB: 60, legacyMinKB: 40, maxKB: 900 };

let server = null;
async function serve(port) {
  const { spawn } = await import("node:child_process");
  server = spawn("npx", ["next", "start", "-p", String(port)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], detached: true });
  const b = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(b + "/robots.txt")).ok) return b;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("links: next start did not answer");
}

let base = typeof flag("base") === "string" ? flag("base") : null;
if (flag("serve")) base = await serve(typeof flag("serve") === "string" ? flag("serve") : 3423);
const ROUTES = typeof flag("route") === "string" ? flag("route").split(",") : discoverRoutes(ROOT);
const origin = new URL(base).origin;

const fails = [];
const fail = (where, msg) => fails.push({ where, msg });
const ids = new Map(); // path -> Set of ids
const links = new Map(); // href (absolute) -> Set of pages
const external = new Map();
const imgBytes = new Map(); // url -> { bytes, type }
const t0 = Date.now();

const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
try {
  for (const launched of [false, true]) {
    for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 3]]) {
      for (const route of ROUTES) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: "reduce" });
        const page = await ctx.newPage();
        const where = `${route}${launched ? " (launched)" : ""} at ${w}`;
        page.on("response", async (res) => {
          const url = res.url();
          if (!url.startsWith(origin)) return;
          const st = res.status();
          if (st >= 400) fail(where, `${new URL(url).pathname} answered ${st} (${res.request().resourceType()})`);
          if (res.request().resourceType() === "image" && st < 300) {
            const len = Number(res.headers()["content-length"] || 0) || (await res.body().catch(() => Buffer.alloc(0))).length;
            imgBytes.set(url, { bytes: len, type: (res.headers()["content-type"] || "").split(";")[0] });
          }
        });
        await page.goto(`${base}${route}${launched ? "?checkout=1" : ""}`, { waitUntil: "load", timeout: 90_000 });
        await page.evaluate(() => document.fonts && document.fonts.ready);
        const H = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < H; y += 700) {
          await page.evaluate((yy) => window.scrollTo(0, yy), y);
          await page.waitForTimeout(80);
        }
        await page.waitForTimeout(800);
        const got = await page.evaluate((dpr) => {
          const out = { ids: [...document.querySelectorAll("[id]")].map((e) => e.id), links: [], imgs: [] };
          for (const a of document.querySelectorAll("a[href]")) out.links.push(a.getAttribute("href"));
          for (const img of document.querySelectorAll("img")) {
            const r = img.getBoundingClientRect();
            const shown = r.width > 1 && r.height > 1 && getComputedStyle(img).visibility !== "hidden";
            out.imgs.push({ src: img.currentSrc || img.src, alt: img.hasAttribute("alt"), nw: img.naturalWidth, nh: img.naturalHeight, w: r.width, h: r.height, shown, fit: getComputedStyle(img).objectFit, inPicture: img.parentElement?.tagName === "PICTURE", label: img.closest("[aria-label]")?.getAttribute("aria-label") || img.className.toString().slice(0, 40) });
          }
          return out;
        }, dpr);
        const path = new URL(page.url()).pathname;
        ids.set(path, new Set([...(ids.get(path) || []), ...got.ids]));
        for (const href of got.links) {
          if (/^(mailto|tel):/.test(href)) continue;
          let u;
          try {
            u = new URL(href, page.url());
          } catch {
            fail(where, `a link that isn't a URL: ${href}`);
            continue;
          }
          if (u.origin !== origin) {
            if (u.protocol !== "https:") fail(where, `an outside link that isn't https: ${href}`);
            if (!external.has(u.href)) external.set(u.href, new Set());
            external.get(u.href).add(route);
            continue;
          }
          const k = u.pathname + u.hash;
          if (!links.has(k)) links.set(k, new Set());
          links.get(k).add(where);
        }
        for (const im of got.imgs) {
          const name = decodeURIComponent((im.src || "").split("/").pop() || "").slice(0, 60);
          if (!im.alt) fail(where, `an image without alt: ${name} (${im.label})`);
          if (!im.shown || !im.nw || !im.src || im.src.startsWith("data:") || /\.svg($|\?)/.test(im.src)) continue;
          // What the box needs at this density (cover crops: the larger side ratio decides).
          const needW = im.w * dpr;
          const needH = im.h * dpr;
          const scale = im.fit === "cover" ? Math.max(needW / im.nw, needH / im.nh) : Math.min(needW / im.nw, needH / im.nh);
          const over = scale > 0 ? 1 / scale : 0;
          const info = imgBytes.get(im.src);
          const kb = info ? info.bytes / 1024 : 0;
          if (process.env.LINKS_DEBUG && over > 1.3) console.log(`\n  [debug] ${name} ${im.nw}x${im.nh} ${Math.round(kb)}KB box ${Math.round(im.w)}x${Math.round(im.h)}@${dpr} over ${over.toFixed(2)} ${where}`);
          if (over > LIMITS.oversize && kb > LIMITS.oversizeMinKB) fail(where, `${name} is ${im.nw}x${im.nh} (${Math.round(kb)} KB) for a ${Math.round(im.w)}x${Math.round(im.h)} box at ${dpr}x: ${over.toFixed(1)}x the pixels it needs`);
        }
        await ctx.close();
        process.stdout.write(".");
      }
    }
  }
  // Internal links: each path answers, each fragment exists on its page.
  for (const [k, pages] of links) {
    const [p, hash] = k.split("#");
    const res = await fetch(origin + p, { redirect: "follow" }).catch(() => null);
    const from = [...pages][0];
    if (!res || res.status >= 400) {
      fail(from, `a link to ${k} answers ${res ? res.status : "nothing"}`);
      continue;
    }
    if (hash && ids.has(p) && !ids.get(p).has(decodeURIComponent(hash))) fail(from, `a link to ${k}: no element with id "${hash}" on ${p}`);
  }
  if (process.env.LINKS_DEBUG) for (const [url, info] of [...imgBytes].sort((a, b) => b[1].bytes - a[1].bytes).slice(0, 12)) console.log(`  [debug] ${Math.round(info.bytes / 1024)}KB ${info.type} ${new URL(url).pathname}`);
  for (const [url, info] of imgBytes) {
    const kb = info.bytes / 1024;
    const name = decodeURIComponent(new URL(url).pathname.split("/").pop());
    if (kb > LIMITS.maxKB) fail("images", `${name} is ${Math.round(kb)} KB (limit ${LIMITS.maxKB})`);
    if (/image\/(png|jpeg)/.test(info.type) && kb > LIMITS.legacyMinKB && !/\/(og|icons|brand|logos|social)\//.test(new URL(url).pathname)) fail("images", `${name} (${Math.round(kb)} KB) is served as ${info.type}: AVIF or WebP would be smaller`);
  }
} finally {
  await browser.close();
  try {
    if (server) process.kill(-server.pid, "SIGTERM");
  } catch {}
}

const byMsg = new Map();
for (const f of fails) {
  if (!byMsg.has(f.msg)) byMsg.set(f.msg, []);
  byMsg.get(f.msg).push(f.where);
}
const line = `Links and assets: ${ROUTES.length} pages before and after launch at 1440 and 390, ${links.size} internal links, ${external.size} outside links, ${imgBytes.size} images; ${byMsg.size} problem${byMsg.size === 1 ? "" : "s"} (${Math.round((Date.now() - t0) / 1000)} s).`;
console.log("\n" + line);
for (const [m, w] of byMsg) console.log(`  ${m}  <- ${[...new Set(w)].slice(0, 3).join("; ")}${w.length > 3 ? ` and ${w.length - 3} more` : ""}`);
console.log(`Outside links (listed, not fetched): ${[...external.keys()].join(", ")}`);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, [`## Links and assets`, line, ...[...byMsg].map(([m, w]) => `- ${m} (${w.length})`), "", `Outside links: ${[...external.keys()].join(", ")}`].join("\n") + "\n", { flag: "a" });
process.exit(byMsg.size ? 1 : 0);

/**
 * Copy check (overnight round, owner; CLAUDE.md and docs/designer-brief.md): the words a
 * visitor can read, on every page, before and after launch, must not contain
 *
 * - the banned words: unlock, elevate, seamless, supercharge (any form);
 * - an em dash (U+2014) or an exclamation mark;
 * - "Liquid Glass" or "iOS";
 * - emoji;
 * - a later price before launch (only "$6.99 launch price. One payment." is shown).
 *
 * Read: the rendered text of each page after every section has mounted, plus every
 * aria-label, title, alt and placeholder, the document title, and the description, Open
 * Graph and Twitter meta. The license email (emails/*.html) and the docs guides
 * (src/content/docs/*.mdx) are read from source too, since some of their text only shows
 * in an inbox or a guide state the crawl doesn't open. Widget sample data counts as copy
 * too (a widget's picture is read like any other line on the page).
 *
 *   node scripts/lint/copy-lint.mjs --serve[=port] | --base=http://localhost:3000 [--route=/,/pricing]
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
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

export const RULES = [
  { id: "banned word", re: /\b(unlock(s|ed|ing)?|elevat(e|es|ed|ing)|seamless(ly)?|supercharg(e|es|ed|ing))\b/gi },
  { id: "em dash", re: /\u2014/g },
  { id: "Liquid Glass", re: /liquid\s+glass/gi },
  { id: "iOS", re: /\biOS\b/g },
  { id: "emoji", re: /(?![\u00a9\u00ae\u2122])\p{Extended_Pictographic}/gu },
  { id: "later price", re: /\$9\.99/g, prelaunchOnly: true },
  // Owner, 2026-12-22: "Do not disturb", sentence case, everywhere (Windows' own name for it).
  { id: "Do not disturb spelling", re: /(?!Do not disturb\b)\b[Dd][Oo]\s+[Nn][Oo][Tt]\s+[Dd][Ii][Ss][Tt][Uu][Rr][Bb]\b/g },
  // KD tester, the owner's promises (orchestrator, 2026-12-23): wordings that aren't true.
  // KD-019: it runs on top of Windows and doesn't patch it; settings changed through it stay.
  { id: "claim: modifies Windows", re: /\bnever (modifies|changes|modify|change) (Windows|it)\b/gi },
  // KD-020: your own Do not disturb stays as you left it; only Kaleo's change is put back.
  { id: "claim: Do not disturb restored", re: /your (own )?(Do not disturb )?setting (is restored|comes back)|puts? your (own )?(Do not disturb )?setting back/gi },
  // KD-021: the calendar link is downloaded from the calendar's server, not read on this PC only.
  { id: "claim: calendar on this PC", re: /reads your calendar link/gi },
  // KD-022: offline, a spot can't be released in Settings; email is the only way.
  { id: "claim: offline release", re: /offline, release the spot/gi },
  // KD-024: the trial runs 7 full days (7 x 24 hours) from the first start, not "on day 7".
  { id: "claim: day 7", re: /\b(on|end of) day 7\b|\bDay 7:/g },
  // The app's own words: "Enter license key".
  { id: "wording: Enter license key", re: /enter your key in Settings/gi },
  // Round 1W: the app's menu and its uninstaller say "Quit Kaleo Dock", never "Close".
  { id: "wording: Quit Kaleo Dock", re: /\b(close|exit) Kaleo Dock\b/gi },
  // Round 1Y (KD-190, KD-194): where a guide and the app differed. A new PC opens on its free days, not on
  // a key prompt; Release this PC asks first; Keep awake's first press is 1 hour. KD-397: the Control Center
  // tile beside the Windows settings link says "Kaleo quiet" (the app shortened it on 24 Dec, KD-231); the
  // Do not disturb widget keeps "Kaleo Dock quiet", so only the tile's wording is held.
  { id: "wording: a new PC opens on its trial", re: /When Kaleo Dock opens, paste the key|enter the same key on your new PC now/gi },
  { id: "wording: the tile says Kaleo quiet", re: /\btile says Kaleo Dock quiet\b/gi },
  { id: "wording: Release this PC asks first", re: /freed straight away/gi },
  { id: "wording: Keep awake is 1 hour first", re: /awake until you stop/gi },
];
const BANG = { id: "exclamation mark", re: /!/g };

function hits(text, where, { launched, sample = false } = {}) {
  const out = [];
  for (const r of [...RULES, ...(sample ? [] : [BANG])]) {
    if (r.prelaunchOnly && launched) continue;
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(text))) {
      const s = Math.max(0, m.index - 40);
      out.push({ rule: r.id, where, text: text.slice(s, m.index + m[0].length + 40).replace(/\s+/g, " ").trim() });
    }
  }
  return out;
}

// ---- source files that the crawl can't fully reach -----------------------------------------
function sourceHits() {
  const out = [];
  const files = [
    ...readdirSync(join(ROOT, "emails")).filter((f) => f.endsWith(".html")).map((f) => join(ROOT, "emails", f)),
    ...readdirSync(join(ROOT, "src/content/docs")).filter((f) => f.endsWith(".mdx")).map((f) => join(ROOT, "src/content/docs", f)),
  ];
  for (const f of files) {
    let t = readFileSync(f, "utf8");
    // Text only: drop tags, comments, front-matter keys stay (descriptions are copy), and code blocks.
    t = t.replace(/<!--[\s\S]*?-->/g, " ").replace(/```[\s\S]*?```/g, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\{\/\*[\s\S]*?\*\/\}/g, " ");
    // MDX/JSX expressions and markdown syntax that uses "!" (images) aren't copy.
    t = t.replace(/!\[/g, "[").replace(/\{[^{}]*\}/g, " ").replace(/&[a-z]+;/gi, " ");
    out.push(...hits(t, f.slice(ROOT.length + 1), { launched: true }));
  }
  return out;
}

// ---- the crawl ------------------------------------------------------------------------------
async function crawl(base, routes) {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
  const out = [];
  try {
    for (const launched of [false, true]) {
      for (const route of routes) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
        await page.goto(`${base}${route}${launched ? "?checkout=1" : ""}`, { waitUntil: "load", timeout: 90_000 });
        await page.evaluate(() => document.fonts && document.fonts.ready);
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < h; y += 800) {
          await page.evaluate((yy) => window.scrollTo(0, yy), y);
          await page.waitForTimeout(60);
        }
        await page.waitForTimeout(500);
        const got = await page.evaluate(() => {
          const isSample = (el) => !!el.closest("[data-wf], .wf, .kit-w, [data-k=widget], .isl, .kdock, .desktop, [data-sample]");
          const copy = [];
          const sample = [];
          // Visible text, split by whether it sits inside a widget's or a desktop's picture.
          const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const p = n.parentElement;
            if (!p || p.closest("script, style, noscript, code, pre, kbd")) continue;
            const t = n.nodeValue;
            if (!t.trim()) continue;
            (isSample(p) ? sample : copy).push(t);
          }
          for (const el of document.querySelectorAll("[aria-label], [title], [alt], [placeholder]")) {
            for (const a of ["aria-label", "title", "alt", "placeholder"]) {
              const v = el.getAttribute(a);
              if (v && !(el.tagName === "svg" && a === "title")) (isSample(el) ? sample : copy).push(v);
            }
          }
          copy.push(document.title);
          for (const m of document.querySelectorAll('meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]')) {
            const k = m.getAttribute("property") || m.getAttribute("name");
            if (/(title|description|image:alt)$/.test(k)) copy.push(m.getAttribute("content") || "");
          }
          return { copy: copy.join("\n"), sample: sample.join("\n") };
        });
        const where = `${route}${launched ? " (launched)" : ""}`;
        out.push(...hits(got.copy, where, { launched }), ...hits(got.sample, `${where}, in a widget or desktop`, { launched, sample: false }));
        await page.close();
        process.stdout.write(".");
      }
    }
  } finally {
    await browser.close();
  }
  return out;
}

// ---- run --------------------------------------------------------------------------------------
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
  throw new Error("copy-lint: next start did not answer");
}
let base = typeof flag("base") === "string" ? flag("base") : null;
if (flag("serve")) base = await serve(typeof flag("serve") === "string" ? flag("serve") : 3419);
const all = sourceHits();
try {
  if (base) all.push(...(await crawl(base, typeof flag("route") === "string" ? flag("route").split(",") : discoverRoutes(ROOT))));
} finally {
  try {
    if (server) process.kill(-server.pid, "SIGTERM");
  } catch {}
}
const seen = new Set();
const uniq = all.filter((h) => {
  const k = `${h.rule}|${h.text}`;
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});
const line = `Copy: ${base ? "every page before and after launch, " : ""}the docs and the emails; ${uniq.length} problem${uniq.length === 1 ? "" : "s"}.`;
console.log("\n" + line);
for (const h of uniq) console.log(`  [${h.rule}] ${h.where}: …${h.text}…`);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, [`## Copy`, line, ...uniq.map((h) => `- [${h.rule}] ${h.where}: ${h.text}`)].join("\n") + "\n", { flag: "a" });
process.exit(uniq.length ? 1 : 0);

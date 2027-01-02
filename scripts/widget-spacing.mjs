#!/usr/bin/env node
/**
 * Widget spacing test (round 16). Loads /dev/widget-audit from a running server
 * and measures every catalogue widget at S, M and L in Light and Dark (and the
 * hero's desk cards, ?hero=1, as "Hero desk") against
 * docs/claude/widget-layout-rules.md (Figma Foundations "Widget spacing"):
 *
 *   frame      the face is drawn on the shared WidgetFrame
 *   inset      nothing closer than 16 to the tile's outer edge (boxes and text)
 *   gap        every vertical gap between body children (and inside stacks and
 *              wells) is on the scale 0, 4, 8, 12, 16, 24, 32
 *   head-gap   header to body (and body to footer) is the size's gap (S/M 12,
 *              L 16) and never smaller than a gap inside the body
 *   ring       (round 25) a widget's ring, gauge or dial (a .wf-ring of 80 or more)
 *              is 88 at S and M, 120 at L
 *   hero       hero font size per size (value 36/48, ring 26/36, a time in a ring 18
 *              (ringTime, the Focus timer as Figma sets it), phrase 18/26;
 *              clock 64, calculator 48, specimen only with their exception);
 *              no text over 18 px that isn't a hero; values on one line
 *   ramp       every text size on the ramp 11, 12, 13, 14, 18, 26, 36, 48, 64
 *   overflow   no scroll overflow, nothing outside its slot, no text cut by its
 *              box (an explicit ellipsis on a .wf-trunc line is noted, not failed;
 *              the header title may not be cut at all)
 *   between    no vertical stack spread with space-between
 *   font       Funnel Display or Funnel Sans; JetBrains Mono only in the 14
 *              code widgets
 *   white      no pure #FFFFFF text or fill
 *
 * Slack pass: text does not render the same width everywhere. On the GitHub
 * Actions runner (ubuntu, Playwright Chromium) the faces measured about 4% wider
 * than on a dev machine, and Windows and Mac differ again, so a face with 0 to 2 px
 * to spare passes here and clips there. `--slack=<em>` injects
 * `letter-spacing: <em> !important` on every .wf text (.wf-text), header title and
 * chip before measuring, which makes the text roughly 2 to 4% wider, and every
 * rule above must still pass. It is not a loosening: the rules and tolerances are
 * the same, only the text is wider. `--slack=0,0.02em` runs one pass per value
 * (0 is the normal pass) on the same page loads and server, prints each pass's
 * counts and fails if any pass misses. `npm run check` (what CI runs) does exactly
 * that, so a face needs real room for its text, not 0 px of it. A slack pass
 * writes its own report next to the main one (...report.slack-0.02em.json).
 *
 * Usage: node scripts/widget-spacing.mjs <base-url> | --serve[=port]
 *        [--cat=Utilities,Builders] [--names=Paddle,GLM] [--migrated]
 *        [--slack=0.02em | --slack=0,0.02em] [--json=path] [--inject-css="..."] [--hero | --hero=only | --hero=0]
 * Prints counts (checked, failed) per pass and every failure, writes a JSON report
 * (default .next/widget-spacing-report.json) and exits 1 on any miss.
 * Playwright: `playwright` from node_modules or the global install (NODE_PATH).
 */

import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("widget-spacing: Playwright is not installed (npm i -D playwright, or set NODE_PATH to a global install).");
  process.exit(2);
}

const args = process.argv.slice(2);
const flag = (k) => {
  const a = args.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes("=") ? a.slice(a.indexOf("=") + 1) : true;
};

/*
 * --serve[=port]: start the built app (`next start`, with WIDGET_AUDIT=1 so the
 * audit route answers in production), test it, stop it. `npm run check` builds
 * first and then runs this.
 */
let server = null;
let base = (args.find((a) => !a.startsWith("--")) || process.env.WIDGET_AUDIT_URL || "").replace(/\/$/, "");
if (flag("serve")) {
  const port = typeof flag("serve") === "string" ? flag("serve") : process.env.PORT || "3381";
  const { spawn } = await import("node:child_process");
  server = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "start", "-p", port], {
    env: { ...process.env, WIDGET_AUDIT: "1" },
    stdio: ["ignore", "pipe", "pipe"],
    // Its own process group, so stopping it also stops the next-server npx starts.
    detached: process.platform !== "win32",
  });
  server.stderr.on("data", (d) => process.stderr.write(d));
  base = `http://localhost:${port}`;
  const stop = () => {
    if (!server || server.exitCode !== null) return;
    try {
      if (process.platform === "win32") server.kill("SIGTERM");
      else process.kill(-server.pid, "SIGTERM");
    } catch {
      /* already gone */
    }
  };
  process.on("exit", stop);
  process.on("SIGINT", () => (stop(), process.exit(130)));
  await new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error("next start did not report ready in 90 s")), 90_000);
    server.stdout.on("data", (d) => {
      process.stdout.write(d);
      if (/ready|started server|Local:/i.test(String(d))) {
        clearTimeout(t);
        ok();
      }
    });
    server.on("exit", (c) => {
      clearTimeout(t);
      no(new Error(`next start exited with ${c}`));
    });
  });
}
if (!base) {
  console.error("Usage: node scripts/widget-spacing.mjs <base-url> | --serve[=port]  [--cat=A,B] [--names=A,B] [--migrated] [--slack=0,0.02em] [--json=path]");
  process.exit(2);
}
const jsonPath = resolve(typeof flag("json") === "string" ? flag("json") : ".next/widget-spacing-report.json");

/* ---------- In the page: measure every tile ---------- */

function measure() {
  const SCALE = [0, 4, 8, 12, 16, 24, 32];
  const RAMP = [11, 12, 13, 14, 18, 26, 36, 48, 64];
  const HEAD_GAP = { S: 12, M: 12, L: 16 };
  const HERO = {
    value: { S: 36, M: 36, L: 48 },
    ring: { S: 26, M: 26, L: 36 },
    ringTime: { S: 18, M: 18, L: 18 },
    phrase: { S: 18, M: 18, L: 26 },
    clock: { S: 64, M: 64, L: 64 },
    calc: { S: 48, M: 48, L: 48 },
    specimen: { S: 36, M: 48, L: 48 },
  };
  const NEED = { clock: "clock", calc: "calculator", specimen: "specimen" };
  const INSET = 16;
  // Round 25: a widget's ring, gauge or dial is 88 at S and M, 120 at L (painted size).
  const RING = { S: 88, M: 88, L: 120 };
  const EPS = 0.75;
  const onScale = (g) => SCALE.some((s) => Math.abs(g - s) <= EPS);
  const r1 = (n) => Math.round(n * 10) / 10;
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const inFlow = (el) => {
    const cs = getComputedStyle(el);
    return cs.position !== "absolute" && cs.position !== "fixed" && cs.display !== "none";
  };
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const label = (el) => {
    const t = (el.textContent || "").trim().replace(/\s+/g, " ");
    return `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}${t ? ` "${t.slice(0, 28)}"` : ""}`;
  };
  /** Vertical gaps between a column's in-flow children, top to bottom. */
  const colGaps = (el) => {
    const kids = [...el.children].filter((c) => inFlow(c) && visible(c)).map((c) => ({ c, b: c.getBoundingClientRect() }));
    kids.sort((a, b) => a.b.top - b.b.top);
    const out = [];
    for (let i = 1; i < kids.length; i++) out.push({ gap: kids[i].b.top - kids[i - 1].b.bottom, a: kids[i - 1].c, b: kids[i].c });
    return out;
  };
  const results = [];
  for (const tile of document.querySelectorAll("[data-audit-tile]")) {
    const res = { widget: tile.dataset.widget, size: tile.dataset.size, tone: tile.dataset.tone, fails: [], notes: [] };
    const fail = (check, msg) => res.fails.push({ check, msg });
    results.push(res);
    if (!("migrated" in tile.dataset)) {
      fail("frame", "not on the shared WidgetFrame yet");
      continue;
    }
    const frame = tile.querySelector(":scope > .wf");
    if (!frame) {
      fail("frame", "no .wf frame in the card");
      continue;
    }
    const size = frame.dataset.size;
    if (size !== res.size) fail("frame", `frame size ${size} on a ${res.size} tile`);
    const exception = frame.dataset.exception || null;
    const code = "code" in tile.dataset;
    const T = tile.getBoundingClientRect();
    const head = frame.querySelector('[data-wf-slot="header"]');
    const body = frame.querySelector('[data-wf-slot="body"]');
    const foot = frame.querySelector('[data-wf-slot="footer"]');
    if (!head || !body) {
      fail("frame", "missing header or body slot");
      continue;
    }

    // inset: every visible box and every line of text keeps 16 from the tile's outer edge.
    const all = [...frame.querySelectorAll("*")].filter((el) => !(el instanceof SVGElement && !(el instanceof SVGSVGElement)) && visible(el));
    const edgeOff = (b) => Math.min(b.left - T.left, T.right - b.right, b.top - T.top, T.bottom - b.bottom);
    for (const el of all) {
      const r = el.getBoundingClientRect();
      // Round 42 (Figma): the Coming soon pill hangs 3 px above the 16 px header, so 13 from the top.
      const d = el.closest("[data-wf-soon]") ? Math.min(r.left - T.left, T.right - r.right, r.top - T.top + 3, T.bottom - r.bottom) : edgeOff(r);
      if (d < INSET - EPS) fail("inset", `${label(el)} is ${r1(d)} from the edge`);
    }
    const walker = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || !visible(n.parentElement)) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      // A line that ends in an ellipsis is clipped by its own box: measure what shows.
      const own = n.parentElement;
      const clip = getComputedStyle(own).overflowX !== "visible" ? own.getBoundingClientRect() : null;
      for (const b of rg.getClientRects()) {
        // Horizontal inset from the text's glyph run; vertical from its box (line boxes of trimmed display text overhang by design).
        const left = clip ? Math.max(b.left, clip.left) : b.left;
        const right = clip ? Math.min(b.right, clip.right) : b.right;
        const d = Math.min(left - T.left, T.right - right);
        if (d < INSET - EPS) fail("inset", `text "${n.textContent.trim().slice(0, 24)}" is ${r1(d)} from the edge`);
      }
    }

    // slots: header to body and body to footer.
    const H = head.getBoundingClientRect();
    const B = body.getBoundingClientRect();
    const headGap = B.top - H.bottom;
    if (Math.abs(headGap - HEAD_GAP[size]) > EPS) fail("head-gap", `header to body is ${r1(headGap)}, the ${size} gap is ${HEAD_GAP[size]}`);
    if (foot) {
      const F = foot.getBoundingClientRect();
      const fg = F.top - B.bottom;
      if (Math.abs(fg - HEAD_GAP[size]) > EPS) fail("head-gap", `body to footer is ${r1(fg)}, the ${size} gap is ${HEAD_GAP[size]}`);
    }
    const bodyJustify = getComputedStyle(body).justifyContent.replace("flow-", "flex-");
    if (exception === "chartRow" ? bodyJustify !== "flex-end" : !["flex-start", "normal", "start"].includes(bodyJustify)) fail("between", `body justify-content is ${bodyJustify}`);

    // gaps: body children, and inside every stack and well in the body and footer.
    let maxBodyGap = 0;
    const columns = [body, ...body.querySelectorAll("[data-wf-stack], .wf-well:not(.is-row)")];
    for (const col of columns) {
      for (const { gap, a, b } of colGaps(col)) {
        if (col === body || body.contains(col)) maxBodyGap = Math.max(maxBodyGap, gap);
        if (gap < -EPS) fail("gap", `${label(b)} overlaps ${label(a)} by ${r1(-gap)}`);
        else if (!onScale(gap)) fail("gap", `${r1(gap)} between ${label(a)} and ${label(b)}`);
      }
    }
    if (foot)
      for (const col of foot.querySelectorAll("[data-wf-stack], .wf-well:not(.is-row)"))
        for (const { gap, a, b } of colGaps(col)) if (!onScale(gap)) fail("gap", `${r1(gap)} between ${label(a)} and ${label(b)} (footer)`);
    if (headGap + EPS < maxBodyGap) fail("head-gap", `header gap ${r1(headGap)} is smaller than a body gap of ${r1(maxBodyGap)}`);

    // space-between in any vertical stack.
    for (const el of all) {
      const cs = getComputedStyle(el);
      if (cs.display.includes("flex") && cs.flexDirection.startsWith("column") && /space-(between|around|evenly)/.test(cs.justifyContent)) fail("between", `${label(el)} spreads its rows with ${cs.justifyContent}`);
    }

    // overflow: scroll overflow, boxes outside their slot, text cut by its box.
    for (const el of [frame, body]) {
      if (el.scrollWidth > el.clientWidth + 1 || (el === frame && el.scrollHeight > el.clientHeight + 1)) fail("overflow", `${el === frame ? "frame" : "body"} overflows (${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight})`);
    }
    for (const slot of [head, body, foot].filter(Boolean)) {
      const S = slot.getBoundingClientRect();
      for (const el of slot.querySelectorAll("*")) {
        if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) continue;
        if (!visible(el)) continue;
        const b = el.getBoundingClientRect();
        // Round 42 (Figma): the Coming soon pill (22 tall) hangs 3 px above and below the 16 px header.
        const hang = slot === head && el.closest("[data-wf-soon]") ? 3 : 0;
        if (b.left < S.left - 1 || b.right > S.right + 1 || b.top < S.top - 1 - hang || b.bottom > S.bottom + 1 + hang) {
          fail("overflow", `${label(el)} runs outside the ${slot.dataset.wfSlot} (${r1(b.top - S.top)}, ${r1(S.bottom - b.bottom)} top/bottom)`);
          break;
        }
      }
    }
    // Text is cut when its run is wider than its box, by a fraction of a pixel too (the browser
    // draws an ellipsis or clips then, while scrollWidth rounds it away).
    const cut = (el) => {
      if (el.scrollWidth > el.clientWidth + 1) return true;
      const rg = document.createRange();
      rg.selectNodeContents(el);
      const box = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const inner = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
      // Clipped (overflow hidden) or spilling past its box into a neighbour (overflow visible): both fail.
      return cs.display !== "inline" && rg.getBoundingClientRect().width > inner + 0.25;
    };
    const title = head.querySelector(".wf-head-title");
    if (title && (cut(title) || [...title.querySelectorAll("*")].some(cut))) fail("overflow", `header title "${title.textContent}" is cut`);
    for (const el of all) {
      if (!ownText(el) || el === title || (title && title.contains(el))) continue;
      if (cut(el)) {
        if (el.classList.contains("wf-trunc")) res.notes.push(`ellipsis on "${el.textContent.trim().slice(0, 32)}"`);
        else fail("overflow", `text ${label(el)} is cut by its box (${el.scrollWidth} in ${el.clientWidth})`);
      }
    }

    // hero, ramp, font, white.
    for (const el of all) {
      if (!ownText(el)) continue;
      const cs = getComputedStyle(el);
      const px = parseFloat(cs.fontSize);
      const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
      const hero = el.closest("[data-wf-hero]");
      if (!RAMP.includes(Math.round(px * 100) / 100)) fail("ramp", `${label(el)} is ${px}px`);
      if (px > 18 && !hero) fail("hero", `${label(el)} is ${px}px without a hero style`);
      if (/JetBrains Mono/i.test(fam)) {
        if (!code) fail("font", `${label(el)} is in JetBrains Mono outside the code widgets`);
      } else if (!/^Funnel (Display|Sans)/i.test(fam)) fail("font", `${label(el)} is in ${fam}`);
      if (cs.color === "rgb(255, 255, 255)") fail("white", `${label(el)} is pure white`);
    }
    for (const el of all) {
      const cs = getComputedStyle(el);
      if (cs.backgroundColor === "rgb(255, 255, 255)") fail("white", `${label(el)} has a pure white fill`);
    }
    // ring: the widget's ring (a .wf-ring of 80 or more) is the size's ring. A tile with
    // several rings is the written exception (Headphone battery, Device batteries).
    const rings = [...frame.querySelectorAll(".wf-ring")];
    for (const el of rings.length > 1 ? [] : rings) {
      const b = el.getBoundingClientRect();
      if (Math.max(b.width, b.height) >= 80 - EPS && (Math.abs(b.width - RING[size]) > EPS || Math.abs(b.height - RING[size]) > EPS)) fail("ring", `ring is ${r1(b.width)} x ${r1(b.height)}, ${size} wants ${RING[size]}`);
    }
    for (const el of frame.querySelectorAll("[data-wf-hero]")) {
      const kind = el.dataset.wfHero;
      const px = parseFloat(getComputedStyle(el).fontSize);
      const want = HERO[kind]?.[size];
      if (want === undefined) fail("hero", `unknown hero kind ${kind}`);
      else if (Math.abs(px - want) > 0.1) fail("hero", `${kind} hero is ${px}px, ${size} wants ${want}`);
      if (NEED[kind] && exception !== NEED[kind]) fail("hero", `${kind} hero without exception="${NEED[kind]}"`);
      if (kind !== "phrase") {
        const rg = document.createRange();
        rg.selectNodeContents(el);
        const tops = new Set([...rg.getClientRects()].map((b) => Math.round(b.top)));
        if (tops.size > 1) fail("hero", `${kind} hero "${el.textContent}" wraps onto ${tops.size} lines`);
      }
    }
  }
  return { results, fonts: { display: document.fonts.check('36px "Funnel Display"'), sans: document.fonts.check('12px "Funnel Sans"') } };
}

/* ---------- Run ---------- */

/*
 * Passes: "0" is the normal pass, any other value a slack pass at that
 * letter-spacing (see the top of the file). Without --slack: one normal pass.
 */
const slackArg = flag("slack");
const passes = typeof slackArg === "string" ? [...new Set(slackArg.split(",").map((x) => x.trim()).filter(Boolean))] : ["0"];
for (const p of passes) {
  if (p !== "0" && !/^\d*\.?\d+(em|px)$/.test(p)) {
    console.error(`widget-spacing: --slack takes letter-spacing values such as 0.02em, comma separated, 0 for the normal pass (got "${p}").`);
    process.exit(2);
  }
}
const slackCss = (ls) => `.wf .wf-text, .wf .wf-head-title, .wf .wf-chip { letter-spacing: ${ls} !important; }`;
const passName = (p) => `${p === "0" ? "normal" : `slack ${p}`}${typeof flag("inject-css") === "string" ? ", with --inject-css" : ""}`;
const passJson = (p) => (p === "0" ? jsonPath : `${jsonPath.replace(/\.json$/, "")}.slack-${p}.json`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1200 }, deviceScaleFactor: 1 });
page.setDefaultTimeout(120_000);

const qs = (extra) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== false) p.set(k, v === true ? "1" : v);
  return p.toString();
};

const resp = await page.goto(`${base}/dev/widget-audit?${qs({ index: true, cat: flag("cat"), names: flag("names"), migrated: flag("migrated") })}`);
if (!resp || !resp.ok()) {
  console.error(`widget-spacing: ${base}/dev/widget-audit answered ${resp ? resp.status() : "nothing"} (start the server with WIDGET_AUDIT=1).`);
  await browser.close();
  process.exit(2);
}
const index = JSON.parse(await page.textContent("#audit-index"));
const cats = [...new Set(index.widgets.map((w) => w.category))];

const all = Object.fromEntries(passes.map((p) => [p, []]));
let fontsOk = true;
/*
 * Round 16: the hero's desk cards (src/components/kit/HeroDesk.tsx, on the frame since
 * round 16) on /dev/widget-audit?hero=1, measured with the same rules as a category
 * named "Hero desk". They run with a whole-catalogue run (no --cat or --names);
 * --hero adds them to a narrowed run, --hero=only runs them alone, --hero=0 skips them.
 */
const heroFlag = flag("hero");
const heroOnly = heroFlag === "only";
const runHero = heroFlag === "0" ? false : heroFlag ? true : !flag("cat") && !flag("names");
const pages = [
  ...(heroOnly ? [] : cats.map((c) => ({ category: c, url: `${base}/dev/widget-audit?${qs({ cat: c, names: flag("names"), migrated: flag("migrated") })}` }))),
  ...(runHero ? [{ category: "Hero desk", url: `${base}/dev/widget-audit?hero=1` }] : []),
];
for (const { category: c, url } of pages) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForSelector("[data-audit-ready]");
  await page.evaluate(() => document.fonts.ready);
  // --inject-css="...": a self-test hook; break a rule on purpose and the run must fail.
  if (typeof flag("inject-css") === "string") await page.addStyleTag({ content: flag("inject-css") });
  for (const p of passes) {
    // A slack pass adds its style tag and removes it afterwards, so each pass measures the same page.
    const tag = p === "0" ? null : await page.addStyleTag({ content: slackCss(p) });
    await page.waitForTimeout(150);
    const { results, fonts } = await page.evaluate(measure);
    fontsOk &&= fonts.display && fonts.sans;
    for (const r of results) all[p].push({ category: c, ...r });
    if (tag) await tag.evaluate((el) => el.remove());
  }
}
/*
 * Round 44 (owner): no holes on any desk, short last rows included. The Widgets page's
 * desks at their three column counts (1440: 6, 1024: 4, 390: 2): every cell of each desk's
 * rectangle, its last row included, is under a card, and no widget shows twice on a desk.
 *
 * Overnight round (owner): the same with a launch-status filter on. "At launch" and "Coming
 * soon" at every width, "At launch" with reduced motion on as well: no coming-soon tile under
 * At launch (no launch tile under Coming soon), no holes (a filtered desk too small to fill a
 * row may end short, so long as every card sits in its first row band), and every coming-soon
 * S card has its hourglass in the header and the Coming soon chip as its footer row.
 */
const deskFails = [];
let desksChecked = 0;
let filterPasses = 0;
async function mountDesks(dp) {
  // Desks mount their cards as they come near (only the first is eager): bring each into view first.
  for (const id of await dp.$$eval("section[data-category]", (ss) => ss.map((x) => x.id))) {
    // Scroll it into view directly: Playwright's scrollIntoViewIfNeeded first waits for the
    // element to hold still, and a desk filling a few cards per frame keeps growing, which
    // timed out on a busy CI runner (#37's spacing job, 2026-12-22).
    await dp.evaluate((i) => document.getElementById(i)?.scrollIntoView({ block: "start" }), id);
    // A desk mounts its widgets a few per frame: wait until it is filled (data-filled).
    await dp.waitForFunction((i) => document.getElementById(i)?.matches("[data-filled]"), id, { timeout: 20_000 }).catch(() => {});
  }
  await dp.waitForTimeout(400);
}
const measureDesks = (dp) =>
  dp.evaluate(() => {
    const CELL = 164, GAP = 16, STEP = CELL + GAP;
    return [...document.querySelectorAll("section[data-category]")].map((sec) => {
      const cards = [...sec.querySelectorAll("[data-widget]")].filter((e) => e.getBoundingClientRect().width > 0 && !e.parentElement.closest("[data-widget]"));
      const rs = cards.map((e) => e.getBoundingClientRect());
      const base = { category: sec.dataset.category, soon: [], launch: [], footChip: [], noHeadChip: [] };
      if (!rs.length) return { ...base, cards: 0, cols: 0, rows: 0, holes: 0, oneBand: true, dups: [] };
      const left = Math.min(...rs.map((r) => r.left));
      const top = Math.min(...rs.map((r) => r.top));
      // Cards are drawn at the cell scale of their grid: one cell is the smallest card side (an S
      // card's width, or an M card's height). Read from widths alone, a desk with no S card (all
      // M and L, as Builders under At launch) took M's width for a cell and saw holes that weren't there.
      const unit = Math.min(...rs.map((r) => Math.min(r.width, r.height)));
      const scale = unit / CELL;
      const step = STEP * scale;
      const placed = rs.map((r) => ({ c: Math.round((r.left - left) / step), r: Math.round((r.top - top) / step), w: Math.round((r.width + GAP * scale) / step), h: Math.round((r.height + GAP * scale) / step) }));
      const cols = Math.max(...placed.map((p) => p.c + p.w));
      const rows = Math.max(...placed.map((p) => p.r + p.h));
      const taken = new Set();
      for (const p of placed) for (let dr = 0; dr < p.h; dr++) for (let dc = 0; dc < p.w; dc++) taken.add(`${p.r + dr},${p.c + dc}`);
      const names = cards.map((e) => e.dataset.widget);
      const soonOf = (e) => e.matches("[data-soon]") || !!e.querySelector("[data-soon]");
      for (const e of cards) {
        (soonOf(e) ? base.soon : base.launch).push(e.dataset.widget);
        const wf = e.matches(".wf") ? e : e.querySelector(".wf");
        if (!wf || !wf.matches('[data-soon][data-size="S"]')) continue;
        if (!wf.querySelector(".wf-foot [data-wf-soon]")) base.footChip.push(e.dataset.widget);
        if (!wf.querySelector(".wf-head [data-wf-soon]")) base.noHeadChip.push(e.dataset.widget);
      }
      // Cards lying on each other (#41: a size changed in the catalogue, a picture kept its grid). More than 2px both ways.
      const overlaps = [];
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i], b = rs[j];
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 2 && oy > 2) overlaps.push(`${names[i]} and ${names[j]} (${Math.round(ox)} x ${Math.round(oy)} px)`);
      }
      return { ...base, cards: cards.length, cols, rows, holes: cols * rows - taken.size, oneBand: placed.every((p) => p.r === 0), dups: names.filter((n, i) => names.indexOf(n) !== i), overlaps };
    });
  });
// KD-142: the header picture at every width it shows, and every 20 px from 700 to 1000 (an iPad upright).
const heroWidths = [1920, 1440, 1366, 1280, 1100, 1040, 1024, ...Array.from({ length: 16 }, (_, i) => 1000 - i * 20), 390];
if (!flag("cat") && !flag("names") && !heroOnly) {
  // The header's picture (four cards on a named grid) at every width it shows: no card on another.
  // KD-142: also every width from 700 to 1000 (an iPad upright), and the cards against the copy:
  // the headline, its line, the chips and the search must never be under a card.
  for (const width of heroWidths) {
    const hp = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    await hp.goto(`${base}/widgets`, { waitUntil: "load" });
    await hp.evaluate(() => document.fonts.ready);
    await hp.waitForTimeout(600);
    const lying = await hp.evaluate(() => {
      const cs = [...document.querySelectorAll(".wpg-hero-widgets > .wpg-card")].filter((e) => getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0);
      const rs = cs.map((e) => e.getBoundingClientRect());
      const name = (e) => e.querySelector("[data-widget]")?.dataset.widget ?? "?";
      const out = [];
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i], b = rs[j];
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 2 && oy > 2) out.push(`${name(cs[i])} and ${name(cs[j])} (${Math.round(ox)} x ${Math.round(oy)} px)`);
      }
      const copy = [...document.querySelectorAll(".wpg-hero-copy > *")].filter((e) => e.getBoundingClientRect().width > 0);
      for (const card of cs) {
        const a = card.getBoundingClientRect();
        for (const t of copy) {
          const b = t.getBoundingClientRect();
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 2 && oy > 2) out.push(`${name(card)} and the ${t.tagName === "H1" ? "headline" : (t.className.toString().split(" ")[0] || t.tagName.toLowerCase())} (${Math.round(ox)} x ${Math.round(oy)} px)`);
        }
      }
      return out;
    });
    desksChecked++;
    for (const o of lying) deskFails.push(`header picture at ${width}: ${o} lie on each other`);
    await hp.close();
  }
  for (const width of [1440, 1024, 390]) {
    const dp = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    await dp.goto(`${base}/widgets`, { waitUntil: "load" });
    await dp.evaluate(() => document.fonts.ready);
    await dp.waitForTimeout(600);
    await mountDesks(dp);
    for (const d of await measureDesks(dp)) {
      desksChecked++;
      if (d.holes) deskFails.push(`${d.category} at ${width}: ${d.holes} empty cell${d.holes === 1 ? "" : "s"} in ${d.cols} x ${d.rows}`);
      if (d.dups.length) deskFails.push(`${d.category} at ${width}: shows ${[...new Set(d.dups)].join(", ")} twice`);
      for (const o of d.overlaps) deskFails.push(`${d.category} at ${width}: ${o} lie on each other`);
      for (const n of d.footChip) deskFails.push(`${d.category} at ${width}: ${n} S has no Coming soon chip in its footer`);
      for (const n of d.noHeadChip) deskFails.push(`${d.category} at ${width}: ${n} S has no hourglass in the header`);
    }
    await dp.close();
    for (const [status, motion] of [["At launch", "no-preference"], ["At launch", "reduce"], ["Coming soon", "no-preference"]]) {
      const fp = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: motion });
      await fp.goto(`${base}/widgets`, { waitUntil: "load" });
      await fp.evaluate(() => document.fonts.ready);
      await fp.waitForTimeout(600);
      await fp.getByRole("radiogroup", { name: "Launch status" }).getByRole("radio", { name: status === "At launch" ? /^(At launch|In the app)/ : new RegExp(`^${status}`) }).click();
      await fp.waitForTimeout(600);
      await mountDesks(fp);
      const at = `${status}${motion === "reduce" ? " (reduced motion)" : ""} at ${width}`;
      for (const d of await measureDesks(fp)) {
        desksChecked++;
        const wrong = status === "At launch" ? d.soon : d.launch;
        for (const n of wrong) deskFails.push(`${at}: ${d.category} still shows ${n} (${status === "At launch" ? "coming soon" : "at launch"})`);
        if (d.holes && !d.oneBand) deskFails.push(`${at}: ${d.category} has ${d.holes} empty cell${d.holes === 1 ? "" : "s"} in ${d.cols} x ${d.rows}`);
        if (d.dups.length) deskFails.push(`${at}: ${d.category} shows ${[...new Set(d.dups)].join(", ")} twice`);
        for (const o of d.overlaps) deskFails.push(`${at}: ${d.category}: ${o} lie on each other`);
        for (const n of d.footChip) deskFails.push(`${at}: ${d.category}: ${n} S has no Coming soon chip in its footer`);
        for (const n of d.noHeadChip) deskFails.push(`${at}: ${d.category}: ${n} S has no hourglass in the header`);
      }
      filterPasses++;
      await fp.close();
    }
  }
}
await browser.close();

const MAX = Number(process.env.WIDGET_SPACING_MAX_LINES || 400);
const summary = [];
let anyFailed = false;
for (const p of passes) {
  const rows = all[p];
  const failed = rows.filter((r) => r.fails.length);
  if (failed.length) anyFailed = true;
  const byCheck = {};
  for (const r of failed) for (const f of r.fails) byCheck[f.check] = (byCheck[f.check] || 0) + 1;
  const widgets = new Set(rows.map((r) => r.widget));
  const out = passJson(p);
  const report = {
    url: base,
    when: new Date().toISOString(),
    pass: passName(p),
    slack: p === "0" ? null : p,
    scope: { cat: flag("cat") ?? "all", names: flag("names") ?? null, migrated: !!flag("migrated"), injectCss: typeof flag("inject-css") === "string" ? flag("inject-css") : null },
    catalogue: { total: index.total, launch: index.launch, soon: index.soon, groups: index.groups },
    widgets: widgets.size,
    checked: rows.length,
    failed: failed.length,
    failuresByCheck: byCheck,
    fontsLoaded: fontsOk,
    results: rows,
  };
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 2));

  const line = `Widget spacing (${passName(p)}): ${widgets.size} widgets, ${rows.length} variants checked, ${failed.length} failed.`;
  summary.push(line);
  console.log(line);
  if (Object.keys(byCheck).length) console.log(`Failures by check: ${Object.entries(byCheck).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  let lines = 0;
  for (const r of failed) {
    for (const f of r.fails) {
      if (lines++ < MAX) console.log(`  ${r.widget} ${r.size} ${r.tone}: [${f.check}] ${f.msg}`);
    }
  }
  if (lines > MAX) console.log(`  ... ${lines - MAX} more in ${out}`);
  console.log(`Report: ${out}`);
}
if (desksChecked) {
  const line = `Desks: ${desksChecked} checked: the header picture at ${heroWidths.length} widths (every 20 px from 700 to 1000), then every desk at 1440, 1024 and 390 (unfiltered, then ${filterPasses} filter passes: At launch, At launch with reduced motion, Coming soon), ${deskFails.length} failed.`;
  summary.push(line);
  console.log(line);
  for (const f of deskFails) console.log(`  [desk] ${f}`);
  if (deskFails.length) anyFailed = true;
}
if (!fontsOk) console.log("Note: Funnel fonts were not all loaded when measured.");
// Every pass's counts once more at the end, so the last lines of a CI log show them all.
if (passes.length > 1) for (const l of summary) console.log(l);
process.exit(anyFailed ? 1 : 0);

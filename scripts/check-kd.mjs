#!/usr/bin/env node
/**
 * Layout and interaction checks from the KD tester's findings (KD-010 to KD-015 and the small
 * ones). Each check is a function that returns a list of failures (strings); the script prints
 * every check's result and exits 1 if any failed.
 *
 *   node scripts/check-kd.mjs [--base=http://localhost:3412 | --serve[=port]] [--only=kd010,kd011] [--cpu=4]
 *
 * Each check is written to fail on the build before its fix (a3546cd) and pass after.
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
  throw new Error("check-kd: next start did not answer in 60 s");
}

const LAUNCH = { args: ["--font-render-hinting=none", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] };
const size = (s) => {
  const [width, height] = s.split("x").map(Number);
  return { width, height };
};

/* ---------- KD-010: nothing on the desk changes place after it shows ----------
 * The hero's visible items (the left column, the desk widgets, the Scene keys, the glass tray,
 * the Island, the dock's items), every frame from the page's first frame for 3 s. Once an item is
 * visible (visibility visible, opacity above 5% through its ancestors, a box):
 * - its place in the layout (offsets, no transforms) may not change by more than 2 px;
 * - its painted place (with transforms) may not either, except while it or an ancestor runs an
 *   entrance that starts at opacity 0 (it rises in as it fades in, a designed motion): those
 *   frames are left out, and the painted place is taken from the first frame after.
 * The orchestrator's rule (KD-010): layout jumps, not designed motion. */
const DESK_ITEMS = "#top :is(.hero-card-wrap, .kit-w, [data-desk-w], .hk-keys, .glass.tray, [data-dock-item], .isl-site)";
async function kd010(browser, base) {
  const fails = [];
  // Also with the page arriving in two pieces (KD tester, round 2: 7px at 1920 and 1680 in some
  // loads, a first paint before the whole hero had arrived): through a local proxy that sends the
  // HTML up to the end of the hero card's heading, waits 1.5 s, then sends the rest, so the first
  // paint has half the left column. Two loads each, watched for 6 s.
  const split = await splitServer(base);
  const runs = [
    ...(val("sizes")?.split(",") ?? ["1366x768", "1440x900", "1920x1080", "390x844"]).map((s) => ({ s, slow: false })),
    ...(val("sizes") ? [] : ["1920x1080", "1680x1050", "1920x1080", "1680x1050"].map((s) => ({ s, slow: true }))),
  ];
  for (const { s: sz, slow } of runs) {
    const s = slow ? `${sz} slow` : sz;
    const ctx = await browser.newContext({ viewport: size(sz), colorScheme: "dark" });
    const from = slow ? split.url : base;
    await ctx.addInitScript(([sel, ms]) => {
      const rec = (window.__kd010 = new Map());
      const ids = new WeakMap();
      const counts = new Map();
      const t0 = performance.now();
      // The layout place: offsets up the offset parents (transforms do not count in them).
      const layoutAt = (e) => {
        let x = 0;
        let y = 0;
        for (let p = e; p; p = p.offsetParent) {
          x += p.offsetLeft;
          y += p.offsetTop;
        }
        return [Math.round(x), Math.round(y)];
      };
      // An entrance in progress: an animation on the item or an ancestor whose opacity starts at 0.
      const entering = (e) => {
        for (let p = e; p; p = p.parentElement)
          for (const a of p.getAnimations?.() ?? []) {
            if (a.playState === "finished" || a.playState === "idle") continue;
            const k = a.effect?.getKeyframes?.()[0];
            if (k && "opacity" in k && Number(k.opacity) === 0) return true;
          }
        return false;
      };
      const far = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
      const tick = () => {
        const t = Math.round(performance.now() - t0);
        for (const e of document.querySelectorAll(sel)) {
          const r = e.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (getComputedStyle(e).visibility !== "visible") continue;
          let o = 1;
          for (let p = e; p && o > 0.05; p = p.parentElement) o *= +getComputedStyle(p).opacity;
          if (o <= 0.05) continue;
          // One name per item: a dock item by its id, the rest by class and order.
          let id = ids.get(e);
          if (!id) {
            const cls = e.classList;
            const base = e.dataset.dockItem ? `dock:${e.dataset.dockItem}` : ["hero-card-wrap", "kit-w", "hk-keys", "tray", "isl-site"].find((c) => cls.contains(c)) ?? "desk-w";
            const k = (counts.get(base) ?? 0) + 1;
            counts.set(base, k);
            id = k > 1 ? `${base}#${k}` : base;
            ids.set(e, id);
          }
          const lay = layoutAt(e);
          const paint = [Math.round(r.x), Math.round(r.y)];
          let it = rec.get(id);
          if (!it) rec.set(id, (it = { lay, layT: t, paint: null, paintT: 0, worst: null }));
          const dl = far(lay, it.lay);
          if (dl > 2 && dl > (it.worst?.d ?? 0)) it.worst = { d: dl, what: "its place in the layout", from: it.lay, fromT: it.layT, to: lay, t };
          if (entering(e)) continue;
          if (!it.paint) {
            it.paint = paint;
            it.paintT = t;
            continue;
          }
          const dp = far(paint, it.paint);
          if (dp > 2 && dp > (it.worst?.d ?? 0)) it.worst = { d: dp, what: "its painted place", from: it.paint, fromT: it.paintT, to: paint, t };
        }
        if (performance.now() - t0 < ms) requestAnimationFrame(tick);
        else window.__kd010done = 1;
      };
      requestAnimationFrame(tick);
    }, [DESK_ITEMS, slow ? 6000 : 3000]);
    const page = await ctx.newPage();
    await page.goto(`${from}/`, { waitUntil: "commit", timeout: 60000 });
    await page.waitForFunction(() => window.__kd010done, null, { timeout: 60000, polling: 250 }).catch(() => {});
    const items = await page.evaluate(() => [...window.__kd010].map(([id, w]) => ({ id, worst: w.worst })));
    for (const { id, worst: w } of items)
      if (w) fails.push(`${s}: ${id}: ${w.what} moved ${w.d}px after it showed: ${w.from} at ${w.fromT}ms to ${w.to} at ${w.t}ms`);
    if (!items.length) fails.push(`${s}: no desk item seen`);
    if (slow && !split.paused()) fails.push(`${s}: the proxy never split the page (no "</h1>" after the hero card)`);
    await ctx.close();
  }
  split.close();
  return fails;
}

/** A proxy to base that sends "/" in two parts: up to the end of the hero card's heading, then,
 * 1.5 s later, the rest. Everything else passes straight through. */
async function splitServer(base) {
  const http = await import("node:http");
  let paused = 0;
  const srv = http.createServer(async (req, res) => {
    try {
      const r = await fetch(base + req.url, { headers: { "user-agent": req.headers["user-agent"] ?? "", accept: req.headers.accept ?? "*/*" } });
      const headers = {};
      for (const [k, v] of r.headers) if (!["content-encoding", "content-length", "transfer-encoding", "connection"].includes(k)) headers[k] = v;
      if (req.url === "/" && (r.headers.get("content-type") ?? "").includes("text/html")) {
        const html = await r.text();
        const card = html.indexOf("hero-card-wrap");
        const cut = card < 0 ? -1 : html.indexOf("</h1>", card);
        res.writeHead(r.status, headers);
        if (cut < 0) return res.end(html);
        paused++;
        res.write(html.slice(0, cut + 5));
        await new Promise((s) => setTimeout(s, 1500));
        return res.end(html.slice(cut + 5));
      }
      res.writeHead(r.status, headers);
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch {
      res.writeHead(502);
      res.end();
    }
  });
  await new Promise((s) => srv.listen(0, "127.0.0.1", s));
  return { url: `http://127.0.0.1:${srv.address().port}`, paused: () => paused, close: () => srv.close() };
}

/* ---------- KD-012: the menu comes first for the keyboard, and stays on top ----------
 * On the home page and on a page-shell page: the first Tab reaches the skip link, the menu's first
 * link follows within two more; Enter on the skip link puts focus in #main. At the centre of each
 * menu link, at the top of the page and scrolled, the topmost element is in the menu. */
async function kd012(browser, base) {
  const fails = [];
  for (const route of ["/", "/docs"]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(base + route);
    await page.waitForTimeout(1200);
    const where = () =>
      page.evaluate(() => {
        const a = document.activeElement;
        return { skip: a?.classList.contains("skip-link") ?? false, nav: !!a?.closest("header.topnav-wrap"), what: a ? `${a.tagName.toLowerCase()} "${(a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 30)}"` : "none" };
      });
    await page.keyboard.press("Tab");
    const first = await where();
    if (!first.skip) fails.push(`${route}: the first Tab reached ${first.what}, not the skip link`);
    let navAt = 0;
    for (let i = 2; i <= 3 && !navAt; i++) {
      await page.keyboard.press("Tab");
      if ((await where()).nav) navAt = i;
    }
    if (!navAt) fails.push(`${route}: the menu was not reached in 3 Tab presses`);
    // The skip link leads to the content.
    await page.keyboard.press("Shift+Tab");
    if (navAt === 3) await page.keyboard.press("Shift+Tab");
    if ((await where()).skip) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      const inMain = await page.evaluate(() => !!document.activeElement?.closest("#main"));
      if (!inMain) fails.push(`${route}: Enter on the skip link left focus outside #main`);
    }
    for (const y of [0, 2400]) {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForTimeout(600);
      const covered = await page.evaluate(() =>
        [...document.querySelectorAll("header.topnav-wrap nav a, header.topnav-wrap a")]
          .filter((a) => a.getBoundingClientRect().width && getComputedStyle(a).visibility === "visible")
          .map((a) => {
            const r = a.getBoundingClientRect();
            const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return top && !top.closest("header.topnav-wrap") ? `"${a.textContent.trim()}" under ${top.tagName.toLowerCase()}.${String(top.className).split(" ")[0]}` : null;
          })
          .filter(Boolean),
      );
      for (const c of covered) fails.push(`${route} scrolled ${y}: menu link ${c}`);
    }
    await page.close();
  }
  return fails;
}

/* ---------- KD-011: the dock keeps its right margin while its icons grow ----------
 * The hero dock at four widths: the pointer on Start, Search and each app icon in turn. Edit (the
 * dock's last control) may not move more than 2 px from where it rests, and no item may come
 * within 8 px of the glass's right edge. */
async function kd011(browser, base) {
  const fails = [];
  for (const s of val("sizes")?.split(",") ?? ["1366x768", "1440x900", "1536x816", "1920x1080"]) {
    const page = await browser.newPage({ viewport: size(s) });
    await page.goto(`${base}/`);
    await page.waitForTimeout(2500);
    const read = () =>
      page.evaluate(() => {
        const bar = document.querySelector("#top .kdock");
        const edit = document.querySelector("#top [data-edit-toggle]");
        // The dock's items and Edit: not every button's hit area (Show desktop's 24px target
        // reaches into the dock's padding on purpose, #32).
        const items = [...bar.querySelectorAll("[data-dock-item], [data-edit-toggle]")].filter((e) => e.getBoundingClientRect().width);
        return { edge: bar.getBoundingClientRect().right, edit: edit.getBoundingClientRect().right, last: Math.max(...items.map((e) => e.getBoundingClientRect().right)) };
      });
    const rest = await read();
    const targets = await page.evaluate(() =>
      [...document.querySelectorAll('#top .kdock [data-g="apps"] :is(button[aria-label="Start"], button[aria-label="Search"], [data-dock-item])')]
        .map((e) => {
          const r = e.getBoundingClientRect();
          return { name: e.getAttribute("aria-label") || e.dataset.dockItem, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };
        })
        .filter((t) => t.w),
    );
    let worst = null;
    for (const t of targets) {
      await page.mouse.move(t.x, t.y, { steps: 3 });
      await page.waitForTimeout(450);
      const now = await read();
      const moved = Math.round(now.edit - rest.edit);
      const room = Math.round(now.edge - now.last);
      if ((moved > 2 || room < 8) && (!worst || moved > worst.moved)) worst = { name: t.name, moved, room };
    }
    if (worst) fails.push(`${s}: over ${worst.name}, Edit moved ${worst.moved}px and the dock's last item came within ${worst.room}px of the glass's right edge (at rest ${Math.round(rest.edge - rest.edit)}px)`);
    if (!targets.length) fails.push(`${s}: no dock icons found`);
    await page.close();
  }
  return fails;
}

/* ---------- KD-013: on a phone, the Edit panel's heading and Done are on screen ----------
 * #40: also every frame from the tap until the panel rests, CPU 4x, page at 420 (below).
 * 390 wide, 844 and 740 tall: Edit pressed at three scroll positions, then the page scrolled a
 * little more with the panel open. "Build your dock" and Done must be wholly on screen each time. */
async function kd013(browser, base) {
  const fails = [];
  for (const height of [844, 740]) {
    for (const y of [0, 200, 420]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height }, hasTouch: true, isMobile: true });
      const page = await ctx.newPage();
      await page.goto(`${base}/`);
      await page.waitForTimeout(1500);
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForTimeout(400);
      const opened = await page.evaluate(() => {
        const b = document.querySelector("#top [data-edit-toggle]");
        if (!b) return false;
        b.click();
        return true;
      });
      if (!opened) {
        fails.push(`390x${height} at ${y}: no Edit button`);
        await ctx.close();
        continue;
      }
      for (const more of [0, 150, 150]) {
        if (more) await page.evaluate((d) => window.scrollBy(0, d), more);
        await page.waitForTimeout(700);
        const r = await page.evaluate(() => {
          const h = document.querySelector("#tray-title");
          const done = [...document.querySelectorAll(".edit-tray button")].find((b) => b.textContent.trim() === "Done");
          const box = (e) => (e ? e.getBoundingClientRect() : null);
          // Covered: what the screen shows at the middle of each is not that control (the site
          // menu, fixed over the top of the screen, covered "Build your dock").
          const over = (e) => {
            if (!e) return null;
            const b = e.getBoundingClientRect();
            const top = document.elementFromPoint(b.left + Math.min(12, b.width / 2), b.top + b.height / 2);
            if (!top || e.contains(top)) return null;
            const n = top.closest("nav, header, [class*=nav]") ?? top;
            return (n.getAttribute("aria-label") || n.tagName.toLowerCase() + (n.className && typeof n.className === "string" ? "." + n.className.split(" ")[0] : "")).slice(0, 40);
          };
          // Scrolled so far that the dock nears the menu, the panel hides (no room for it): fine,
          // as long as it is hidden, and Edit's own Done on the dock is still there.
          const tray = document.querySelector(".edit-tray");
          if (tray && getComputedStyle(tray).visibility === "hidden") {
            const t = document.querySelector("#top [data-edit-toggle]");
            const tb = t?.getBoundingClientRect();
            return { y: Math.round(scrollY), vh: innerHeight, hidden: true, toggle: !!tb && tb.bottom > 0 && tb.top < innerHeight };
          }
          return { y: Math.round(scrollY), vh: innerHeight, h: box(h), done: box(done), hOver: over(h), doneOver: over(done) };
        });
        if (r.hidden) {
          if (!r.toggle) fails.push(`390x${height}, Edit at ${y}, then scrolled (page at ${r.y}): the panel hid and Edit's own button is off screen`);
          continue;
        }
        for (const [name, b, cov] of [["Build your dock", r.h, r.hOver], ["Done", r.done, r.doneOver]]) {
          const where = `390x${height}, Edit at ${y}${more ? ", then scrolled" : ""} (page at ${r.y})`;
          if (!b || b.top < 0 || b.bottom > r.vh) fails.push(`${where}: "${name}" at ${b ? `${Math.round(b.top)}..${Math.round(b.bottom)}` : "missing"}, screen 0..${r.vh}`);
          else if (cov) fails.push(`${where}: "${name}" is under ${cov}`);
        }
      }
      await ctx.close();
    }
  }
  // #40 (KD Tester, 729cd5e): every frame from the tap until the panel rests, with the CPU 4x
  // slower, at a page scrolled 420: "Build your dock" and Done never under the site menu. The panel
  // used to rise under it about a second late (the hero lost a 56px row on the late edit flag, and
  // the panel's room wasn't measured again).
  for (const height of [844, 740]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(`${base}/`);
    await page.waitForTimeout(2500);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.evaluate(() => window.scrollTo(0, 420));
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      window.__k13 = { frames: [], done: false };
      const t0 = performance.now();
      let still = 0;
      let last = "";
      const tick = () => {
        const tray = document.querySelector("#top .edit-tray");
        const h = document.querySelector("#tray-title");
        const done = tray && [...tray.querySelectorAll("button")].find((b) => b.textContent.trim() === "Done");
        const nav = document.querySelector(".topnav")?.getBoundingClientRect().bottom ?? 0;
        let op = 0;
        if (tray && getComputedStyle(tray).visibility !== "hidden") {
          op = 1;
          for (let e = tray; e && e !== document.body; e = e.parentElement) op *= +getComputedStyle(e).opacity;
        }
        const f = { t: Math.round(performance.now() - t0), nav: Math.round(nav), op: +op.toFixed(2), h: h ? Math.round(h.getBoundingClientRect().top) : null, d: done ? Math.round(done.getBoundingClientRect().top) : null };
        window.__k13.frames.push(f);
        const key = JSON.stringify({ ...f, t: 0 });
        still = key === last ? still + 1 : 0;
        last = key;
        // At rest: nothing changed for 40 frames, at least 2.5 s after the tap; or 8 s at most.
        if ((f.t > 2500 && still >= 40) || f.t > 8000) window.__k13.done = true;
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.locator("#top [data-edit-toggle]").tap();
    await page.waitForFunction(() => window.__k13.done, null, { timeout: 20000 }).catch(() => {});
    const frames = await page.evaluate(() => window.__k13.frames);
    const shown = frames.filter((f) => f.op > 0.05 && f.h !== null);
    const under = shown.filter((f) => f.h < f.nav || (f.d !== null && f.d < f.nav));
    if (!shown.length) fails.push(`390x${height}, Edit at 420, CPU 4x: the panel never showed`);
    else if (under.length)
      fails.push(
        `390x${height}, Edit at 420, CPU 4x: "Build your dock" or Done under the site menu on ${under.length} of ${shown.length} frames, from ${under[0].t} to ${under.at(-1).t} ms after the tap (heading at ${under[0].h}, menu to ${under[0].nav})`,
      );
    await ctx.close();
  }
  return fails;
}

/* ---------- KD-014: Before and after on a phone, nothing covers a desktop icon ----------
 * 390 wide: the section scrolled into view and sampled every 100 ms for 5 s (the divider's intro
 * sweep, then at rest). In Kaleo Dock's half no desktop icon may overlap the Island or the Clock
 * while both are visible (opacity above 5%). */
async function kd014(browser, base) {
  const fails = [];
  for (const [width, height] of [[390, 844], [390, 740], [360, 780]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(`${base}/`);
    await page.waitForTimeout(800);
    for (let k = 0; k < 30 && !(await page.$(".ba-tag")); k++) {
      await page.evaluate(() => window.scrollBy(0, 400));
      // #40 (--cpu=4, a run in five): sections mount in idle time, which waits while the page
      // scrolls; a step every 250 ms could pass the section before it mounted. Up to 700 ms a step.
      await page.waitForSelector(".ba-tag", { state: "attached", timeout: 700 }).catch(() => {});
    }
    await page.evaluate(() => document.querySelector(".ba-tag")?.closest("section")?.scrollIntoView({ block: "center" }));
    const seen = new Map();
    for (let t = 0; t < 50; t++) {
      await page.waitForTimeout(100);
      const hits = await page.evaluate(() => {
        const sec = document.querySelector(".ba-tag")?.closest("section");
        if (!sec) return ["no Before and after section"];
        const op = (e) => {
          let o = 1;
          for (let q = e; q; q = q.parentElement) o *= +getComputedStyle(q).opacity;
          return o;
        };
        const box = (e) => e.getBoundingClientRect();
        const lists = [...sec.querySelectorAll(".desktop-icons")];
        const kaleo = lists[lists.length - 1];
        const cover = [...sec.querySelectorAll(".island-big, .compare-handle"), ...[...sec.querySelectorAll(".md-w")].filter((e) => /\d{1,2}:\d{2}/.test(e.textContent))].filter((e) => op(e) > 0.05);
        const out = [];
        for (const ic of kaleo?.querySelectorAll(".desktop-icon") ?? []) {
          if (op(ic) <= 0.05) continue;
          const a = box(ic);
          for (const c of cover) {
            const b = box(c);
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            const who = c.classList.contains("island-big") ? "the Island" : c.classList.contains("compare-handle") ? "the slider's handle" : "the Clock";
            if (w > 0 && h > 0) out.push(`${who} over "${ic.textContent.trim()}" (${Math.round(w)}x${Math.round(h)}px)`);
          }
        }
        return out;
      });
      for (const h of hits) {
        const [what, size] = h.split(" (");
        const area = size ? size.split("x").reduce((a, b) => a * parseInt(b), 1) : 0;
        if (!seen.has(what) || area > seen.get(what).area) seen.set(what, { area, h });
      }
    }
    for (const { h } of seen.values()) fails.push(`${width}x${height}: ${h} at worst`);
    await ctx.close();
  }
  return fails;
}

/* ---------- KD-015: the email field's mail icon reads on its field; icon colours apply ----------
 * 1. The hero's email field in every Scene (keys 0 to 7), dark and light: the mail icon's colour,
 *    blended over the field, against the field, at least 3:1.
 * 2. On nine pages at two sizes: no stylesheet colour rule aimed at a Kitset icon loses to the
 *    icon's own inline colour (var(--kd-icon-color, currentColor)), which is how the mail icon
 *    lost its dark grey: such a rule must set --kd-icon-color. */
const lum = ([r, g, b]) => {
  const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
async function kd015(browser, base) {
  const fails = [];
  for (const scheme of ["dark", "light"]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    await page.goto(`${base}/`);
    await page.waitForTimeout(1500);
    for (const key of ["0", "1", "2", "3", "4", "5", "6", "7"]) {
      await page.keyboard.press(`Alt+${key}`);
      await page.waitForTimeout(900);
      const r = await page.evaluate(() => {
        const icon = document.querySelector("#top .ls-field-icon");
        const field = document.querySelector("#top .ls-input");
        if (!icon || !field) return null;
        const rgba = (c) => {
          const m = c.match(/[\d.]+/g).map(Number);
          return c.startsWith("color(") ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1];
        };
        return { icon: rgba(getComputedStyle(icon).color), field: rgba(getComputedStyle(field).backgroundColor), scene: document.documentElement.dataset.scene };
      });
      if (!r) {
        fails.push(`${scheme} Alt+${key}: no email field in the hero`);
        continue;
      }
      const a = r.icon[3];
      const ink = [0, 1, 2].map((i) => r.icon[i] * a + r.field[i] * (1 - a));
      const cr = ratio(ink, r.field.slice(0, 3));
      if (cr < 3) fails.push(`${scheme} ${r.scene}: mail icon ${ink.map(Math.round)} on the field ${r.field.slice(0, 3).map(Math.round)}, ${cr.toFixed(2)}:1 (needs 3)`);
    }
    await page.close();
  }
  for (const route of ["/", "/widgets", "/wallpapers", "/docs", "/download", "/thanks", "/changelog", "/roadmap", "/terms"])
    for (const [w, h, scheme] of [[1440, 900, "dark"], [390, 844, "light"]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: scheme });
      await page.goto(base + route).catch(() => {});
      await page.waitForTimeout(1000);
      const dead = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('svg[style*="kd-icon-color"]')) {
          const shown = getComputedStyle(e).color;
          const inline = e.style.getPropertyValue("color");
          e.style.removeProperty("color");
          const sheet = getComputedStyle(e).color;
          e.style.setProperty("color", inline);
          if (sheet !== shown) out.push(`${String(e.getAttribute("class") || "svg").split(" ").filter((c) => c !== "kit")[0] || "svg"} in .${String(e.parentElement.className.baseVal ?? e.parentElement.className).split(" ")[0]}`);
        }
        return [...new Set(out)];
      });
      for (const d of dead) fails.push(`${route} ${w}: a colour rule for ${d} never applies (the icon's inline colour wins): set --kd-icon-color`);
      await page.close();
    }
  return [...new Set(fails)];
}

/* ---------- Small ones from the KD list ----------
 * hint: the Scenes hint's line changes on the first switch; the old and the new line may never
 *   both be visible (opacity above 5%) in the same frame.
 * esc: Esc in the Edit panel puts keyboard focus back on the Edit button. Second case (PR #40, CI):
 *   for Esc and for Done (Enter), focus must already be on the Edit button in the commit that closes
 *   the panel, whether that commit turns it inert (opened after idle) or removes it (opened before
 *   idle, held back on purpose). A MutationObserver sees the panel turn inert or go (a microtask after
 *   React's commit, before any frame) and forces a style pass there, as a slow PC's long task would:
 *   focus still in the inert panel then falls to the page body. Deterministic, no timing. */
async function hint(browser, base) {
  const fails = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/`);
  const shown = await page.waitForSelector("#top .scene-hint .sh-ink", { timeout: 15000 }).catch(() => null);
  if (!shown) return ["the Scenes hint never showed"];
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.__two = 0;
    const t0 = performance.now();
    const tick = () => {
      const n = [...document.querySelectorAll("#top .scene-hint .sh-ink")].filter((e) => {
        let o = 1;
        for (let p = e; p; p = p.parentElement) o *= +getComputedStyle(p).opacity;
        return o > 0.05;
      }).length;
      if (n > 1) window.__two++;
      if (performance.now() - t0 < 900) requestAnimationFrame(tick);
      else window.__twoDone = 1;
    };
    requestAnimationFrame(tick);
  });
  await page.keyboard.press("Alt+2");
  await page.waitForFunction(() => window.__twoDone, null, { timeout: 5000 }).catch(() => {});
  const two = await page.evaluate(() => window.__two);
  if (two) fails.push(`the hint's old and new lines were both visible on ${two} frames of its change`);
  await page.close();
  return fails;
}
async function esc(browser, base) {
  const fails = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/`);
  await page.waitForTimeout(1500);
  await page.focus("#top [data-edit-toggle]");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
  await page.keyboard.press("Tab");
  const before = await page.evaluate(() => !!document.activeElement?.closest(".edit-tray"));
  if (!before) fails.push("Tab after opening Edit did not land in the panel");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  const at = await page.evaluate(() => {
    const a = document.activeElement;
    return a?.matches("[data-edit-toggle]") ? null : a === document.body ? "the page body" : `${a?.tagName.toLowerCase()} "${(a?.textContent || "").trim().slice(0, 30)}"`;
  });
  if (at) fails.push(`after Esc in the Edit panel, focus was on ${at}, not the Edit button`);
  await page.close();
  // #40 (CPU 4x, a run in five): Esc pressed at once after Enter opened the panel, before the dock's
  // late edit flag. It must close the panel and put focus on Edit all the same.
  {
    const p3 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await p3.goto(`${base}/`);
    await p3.waitForTimeout(1500);
    await p3.focus("#top [data-edit-toggle]");
    await p3.keyboard.press("Enter");
    await p3.keyboard.press("Escape");
    await p3.waitForTimeout(700);
    const r = await p3.evaluate(() => ({
      editing: document.documentElement.hasAttribute("data-dock-editing"),
      onEdit: !!document.activeElement?.matches("[data-edit-toggle]"),
    }));
    if (r.editing) fails.push("Esc at once after opening: the Edit panel stayed open");
    else if (!r.onEdit) fails.push("Esc at once after opening: focus was not on the Edit button");
    await p3.close();
  }
  // Second case: the commit that closes the panel, by Esc and by Done, both ways it can close.
  // The panel is mounted hidden in idle time after load (EditTray.tsx): opened after that, closing
  // turns it inert; opened before (idle held back here on purpose), closing removes it. Either way
  // focus must already be on the Edit button in that commit.
  for (const way of ["inert", "removed"]) {
    for (const how of ["Esc", "Done"]) {
      const p2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      if (way === "removed") await p2.addInitScript(() => { window.requestIdleCallback = () => 0; });
      await p2.goto(`${base}/`);
      if (way === "inert") {
        const ready = await p2.waitForSelector("#top .edit-tray", { state: "attached", timeout: 15000 }).catch(() => null);
        if (!ready) {
          fails.push(`${how}, ${way}: the hidden Edit panel never mounted`);
          await p2.close();
          continue;
        }
      } else {
        await p2.waitForTimeout(1500);
        if (await p2.$("#top .edit-tray")) fails.push(`${how}, ${way}: the Edit panel mounted with idle time held back`);
      }
      await p2.focus("#top [data-edit-toggle]");
      await p2.keyboard.press("Enter");
      await p2.waitForTimeout(900);
      if (how === "Esc") await p2.keyboard.press("Tab");
      else {
        const done = await p2.evaluate(() => {
          const b = [...document.querySelectorAll("#top .edit-tray button")].find((e) => /^done$/i.test((e.textContent || "").trim()));
          b?.focus();
          return !!b && document.activeElement === b;
        });
        if (!done) {
          fails.push(`${how}, ${way}: the Edit panel has no Done button to focus`);
          await p2.close();
          continue;
        }
      }
      await p2.evaluate(() => {
        window.__closed = undefined;
        const tray = document.querySelector("#top .edit-tray");
        const mo = new MutationObserver(() => {
          const gone = !tray.isConnected;
          if (!gone && !tray.hasAttribute("inert")) return;
          mo.disconnect();
          void document.body.offsetWidth; // a style and layout pass, as any long task between commit and frame
          const a = document.activeElement;
          window.__closed = {
            gone,
            at: a?.matches("[data-edit-toggle]") ? "" : a === document.body ? "the page body" : `${a?.tagName.toLowerCase()} "${(a?.textContent || "").trim().slice(0, 30)}"${a?.closest(".edit-tray") ? " in the closing panel" : ""}`,
          };
        });
        mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["inert"] });
      });
      await p2.keyboard.press(how === "Esc" ? "Escape" : "Enter");
      await p2.waitForTimeout(400);
      const seen = await p2.evaluate(() => window.__closed);
      if (!seen) fails.push(`${how}, ${way}: the Edit panel was neither turned inert nor removed`);
      else if (seen.gone !== (way === "removed")) fails.push(`${how}, ${way}: the panel was ${seen.gone ? "removed" : "turned inert"}, not ${way === "removed" ? "removed" : "turned inert"} (the case wasn't set up)`);
      else if (seen.at) fails.push(`${how}, ${way}: in the commit that closes the Edit panel, focus was on ${seen.at}, not the Edit button`);
      await p2.close();
    }
  }
  return fails;
}

/* ---------- KD-031: reduced motion, nothing slides in the hero dock ----------
 * Reduced motion at 1440: a dock icon's name tag may not move (translate) as it shows, and with
 * Edit open a Scene switch lands at once: after the frame the new layout appears in, no dock item
 * moves more than 1 px from one frame to the next. */
async function kd031(browser, base) {
  const fails = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`${base}/`);
  await page.waitForTimeout(2000);
  const icon = await page.evaluate(() => {
    const e = document.querySelector('#top .kdock [data-dock-item][data-k="app"], #top .kdock [data-dock-item]');
    const r = e.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.evaluate(() => {
    window.__tip = [];
    const t0 = performance.now();
    const tick = () => {
      for (const t of document.querySelectorAll("#top .dock-tip")) {
        const m = new DOMMatrix(getComputedStyle(t).transform);
        if (+getComputedStyle(t).opacity > 0.02 && (Math.abs(m.m41) > 0.5 || Math.abs(m.m42) > 0.5)) window.__tip.push(`${Math.round(m.m41)},${Math.round(m.m42)}`);
      }
      if (performance.now() - t0 < 400) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.mouse.move(icon.x, icon.y);
  await page.waitForTimeout(500);
  const tip = await page.evaluate(() => window.__tip);
  if (tip.length) fails.push(`a dock name tag slid as it showed (translate ${tip[0]} px, on ${tip.length} frames)`);
  await page.mouse.move(700, 300);
  await page.click("#top [data-edit-toggle]");
  await page.waitForTimeout(1200);
  for (const key of ["2", "1"]) {
    await page.evaluate(() => {
      // The landing: the first frame anything moves (the new Scene's layout), and one more for a
      // second layout pass (the dock's edit size). Any move after those is a slide.
      window.__slide = [];
      window.__at = new Map();
      const t0 = performance.now();
      const last = new Map();
      let landed = -1;
      let frame = 0;
      const tick = () => {
        frame++;
        let moved = false;
        for (const e of document.querySelectorAll("#top [data-dock-item]")) {
          const r = e.getBoundingClientRect();
          const id = e.dataset.dockItem;
          // #44 (CI, once): the last Scene's items leaving the dock take one frame at opacity 0,
          // scaled, before they are removed. That step is not on screen, so it is no slide: only an
          // item that shows in this frame counts (its opacity through the dock, above 2%).
          let o = 1;
          for (let a = e; a && a.id !== "top"; a = a.parentElement) o *= +getComputedStyle(a).opacity;
          if (o <= 0.02) {
            last.delete(id);
            window.__at.delete(id);
            continue;
          }
          const p = last.get(id);
          if (p) {
            const d = Math.max(Math.abs(r.x - p[0]), Math.abs(r.y - p[1]));
            if (d > 1) moved = true;
            // After the landing: where each item stood then, and how far it drifts from there.
            if (landed >= 0 && frame === landed + 2) window.__at.set(id, [r.x, r.y]);
            const at = window.__at.get(id);
            if (at) {
              const drift = Math.max(Math.abs(r.x - at[0]), Math.abs(r.y - at[1]));
              if (drift > 2) window.__slide.push(`${id} ${Math.round(drift)}px`);
            }
          }
          last.set(id, [r.x, r.y]);
        }
        if (moved && landed < 0) landed = frame;
        if (performance.now() - t0 < 1200) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.keyboard.press(`Alt+${key}`);
    await page.waitForTimeout(1400);
    const slid = await page.evaluate(() => window.__slide);
    if (slid.length) fails.push(`Edit open, Alt+${key}: dock items kept moving after the switch landed (${[...new Set(slid.map((x) => x.split(" ")[0]))].slice(0, 4).join(", ")}; ${slid.length} moves)`);
  }
  await ctx.close();
  return fails;
}

/* ---------- The hero's crossfade scrim on load ----------
 * A fresh load (no picks, no input) at 1440 dark and light and 390 dark: nothing switches, so the
 * crossfade scrim (.hero-xfade, the CSS fill and the WebGL engine's alike) stays at 0 on every
 * frame for 4 s. On a dark system it rose to 0.38 about 0.7 s in, as the Desktop's night pair
 * arrived over the same picture: the whole hero dimmed by about a third. */
async function loadscrim(browser, base) {
  const fails = [];
  for (const [w, h, scheme] of [[1440, 900, "dark"], [1440, 900, "light"], [390, 844, "dark"]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
    await ctx.addInitScript(() => {
      window.__scrim = { max: 0, at: 0 };
      const t0 = performance.now();
      const tick = () => {
        const x = document.querySelector("#top .hero-xfade");
        if (x) {
          const o = +getComputedStyle(x).opacity;
          if (o > window.__scrim.max) window.__scrim = { max: o, at: Math.round(performance.now() - t0) };
        }
        if (performance.now() - t0 < 4000) requestAnimationFrame(tick);
        else window.__scrimDone = 1;
      };
      requestAnimationFrame(tick);
    });
    const page = await ctx.newPage();
    await page.goto(`${base}/`);
    await page.waitForFunction(() => window.__scrimDone, null, { timeout: 15000 }).catch(() => {});
    const r = await page.evaluate(() => window.__scrim);
    if (r.max > 0.05) fails.push(`${w}x${h} ${scheme}: the crossfade scrim reached ${r.max.toFixed(2)} at ${r.at}ms of a fresh load, with nothing switching`);
    await ctx.close();
  }
  return fails;
}

/* ---------- KD-059: one press on an Edit panel tile, one toggle ----------
 * Edit open on the hero: a mouse click, a touch tap and Enter, each on an app that isn't in the
 * dock, leave it in the dock (aria-pressed true, still so 1.2 s later). A mouse click used to add
 * it and take it out again (beginDrag's tap toggled it, then the click handler did too, because
 * an app in the dock can't be dragged). */
async function kd059(browser, base) {
  const fails = [];
  let names = null;
  for (const how of ["mouse", "Enter", "touch"]) {
    const touch = how === "touch";
    const ctx = await browser.newContext(touch ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${base}/`);
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector("#top [data-edit-toggle]")?.click());
    await page.waitForTimeout(900);
    if (!names)
      names = await page.evaluate(() =>
        [...document.querySelectorAll(".edit-tray .tray-tile[aria-pressed=false]")]
          .map((b) => b.getAttribute("aria-label") ?? "")
          .filter((l) => /Enter adds it to the dock\.$/.test(l))
          .map((l) => l.split(". ")[0]),
      );
    const name = await page.evaluate((names) => {
      const t = [...document.querySelectorAll(".edit-tray .tray-tile[aria-pressed=false]")].find((b) => names.includes((b.getAttribute("aria-label") ?? "").split(". ")[0]));
      if (!t) return null;
      t.scrollIntoView({ block: "center" });
      t.setAttribute("data-kd059", "");
      return (t.getAttribute("aria-label") ?? "").split(". ")[0];
    }, names ?? []);
    if (!name) {
      fails.push(`${how}: no app outside the dock in the Edit panel`);
      await ctx.close();
      continue;
    }
    await page.waitForTimeout(300);
    const tile = page.locator("[data-kd059]");
    if (how === "mouse") await tile.click();
    else if (how === "touch") await tile.tap();
    else {
      await tile.focus();
      await page.keyboard.press("Enter");
    }
    const at = [];
    for (const ms of [500, 1200]) {
      await page.waitForTimeout(ms === 500 ? 500 : 700);
      at.push(await page.evaluate(() => document.querySelector("[data-kd059]")?.getAttribute("aria-pressed")));
    }
    if (at.some((v) => v !== "true")) fails.push(`${how}: one press on "${name}" left it ${at[1] === "true" ? "in the dock only for a moment" : "out of the dock"} (aria-pressed ${at.join(", then ")})`);
    await ctx.close();
  }
  return fails;
}

/* ---------- Round 1W (KD tester on 766e8ece) ---------- */

/** Every visible control of the hero, and where it sits (x from the left edge of the screen). */
async function heroControls(page) {
  return page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("#top :is(button, a[href], [role=radio], input)")) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || el.closest("[aria-hidden=true], [inert], .sr-only")) continue;
      // Inside a box that scrolls sideways (a chip row), being past the edge is being scrolled away.
      let scroller = false;
      for (let a = el.parentElement; a && a.id !== "top"; a = a.parentElement) {
        const o = getComputedStyle(a).overflowX;
        if ((o === "auto" || o === "scroll") && a.scrollWidth > a.clientWidth) scroller = true;
      }
      if (scroller) continue;
      const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 30);
      out.push({ name, l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) });
    }
    return out;
  });
}

/** KD-157: the Before and after slider says the value it moved to, with the keyboard too. */
async function kd157(browser, base) {
  const fails = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  // The section builds as it nears the screen (as kd014).
  const SEL = 'input[type="range"][aria-valuetext*="percent Windows 11"]';
  for (let k = 0; k < 40 && !(await page.$(SEL)); k++) {
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForSelector(SEL, { state: "attached", timeout: 700 }).catch(() => {});
  }
  const range = page.locator(SEL).first();
  await page.evaluate((s) => document.querySelector(s)?.closest("section")?.scrollIntoView({ block: "center" }), SEL);
  await page.waitForTimeout(600);
  await range.focus();
  for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft", "PageUp", "Home", "End", "ArrowLeft"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(60);
    const [v, text] = await range.evaluate((el) => [el.value, el.getAttribute("aria-valuetext")]);
    if (text !== `${v} percent Windows 11`) fails.push(`after ${key} the slider is at ${v} but says "${text}"`);
  }
  await page.close();
  return fails;
}

/**
 * KD-155: larger text in the browser (its default size at 150% and 200%, 24 and 32 px) on home,
 * on a PC and a phone: no control of the hero past the screen's edges (Edit on the dock, Solid on
 * the switcher), nothing sideways, and the headline below the top bar and the Island.
 */
async function kd155(browser, base) {
  const fails = [];
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const px of [24, 32]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768 });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Page.setFontSizes", { fontSizes: { standard: px, fixed: Math.round((px * 13) / 16) } });
      await page.goto(`${base}/`, { waitUntil: "load" });
      await page.waitForTimeout(1500);
      const at = `${w}x${h} at ${Math.round((px / 16) * 100)}% text`;
      for (const c of await heroControls(page)) if (c.l < 0 || c.r > w) fails.push(`${at}: "${c.name}" runs past the screen (${c.l} to ${c.r})`);
      const g = await page.evaluate(() => {
        const r = (s) => document.querySelector(s)?.getBoundingClientRect();
        const h1 = r("#top h1");
        const nav = r(".topnav");
        const isl = [...document.querySelectorAll("#top .isl")].map((e) => e.getBoundingClientRect()).find((b) => b.width > 0);
        return { sw: document.documentElement.scrollWidth, h1: h1 && [h1.top, h1.left, h1.right], nav: nav && nav.bottom, isl: isl && [isl.bottom, isl.left, isl.right] };
      });
      if (g.sw > w) fails.push(`${at}: the page scrolls sideways (${g.sw} wide)`);
      if (g.h1 && g.nav && g.h1[0] < g.nav - 1) fails.push(`${at}: the headline starts under the top bar (${Math.round(g.h1[0])} < ${Math.round(g.nav)})`);
      if (g.h1 && g.isl && g.h1[0] < g.isl[0] - 1 && g.h1[2] > g.isl[1] && g.h1[1] < g.isl[2]) fails.push(`${at}: the headline starts under the Island (${Math.round(g.h1[0])} < ${Math.round(g.isl[0])})`);
      await ctx.close();
    }
  }
  return fails;
}

/** KD-154: without scripts the hero shows the light Four petals, also on a dark system (its ink is the day's). */
async function kd154(browser, base) {
  const fails = [];
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "dark", javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(`${base}/`, { waitUntil: "load" });
    const r = await page.evaluate(async () => {
      const img = document.querySelector("#top .wall-pair img");
      if (img && !img.complete) await new Promise((ok) => img.addEventListener("load", ok, { once: true }));
      return { src: img?.currentSrc ?? null, tone: document.querySelector("#top .desktop")?.getAttribute("data-tone") };
    });
    if (!r.src || !/four-petals-light/.test(r.src)) fails.push(`${w}x${h}, dark system, no scripts: the hero shows ${r.src} under the day's ink (${r.tone})`);
    await ctx.close();
  }
  return fails;
}

/** KD-158: at 320 and 360 wide no control of the hero runs past the screen (Solid on the switcher), nothing sideways. */
/**
 * KD-191 (round 1Y): the guides and legal pages at 200% text on a phone (320 and 390): nothing scrolls
 * sideways (support@kaleodock.com breaks, a heading's long word breaks) and every tab of the row
 * under the title is on screen (the row wraps).
 */
async function kd191(browser, base) {
  const fails = [];
  const { readdirSync } = await import("node:fs");
  const guides = readdirSync(new URL("../src/content/docs/", import.meta.url)).filter((f) => f.endsWith(".mdx")).map((f) => `/docs/${f.replace(/\.mdx$/, "")}`);
  const routes = ["/docs", ...guides, "/terms", "/refund", "/privacy", "/changelog", "/roadmap"];
  for (const w of [320, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
    for (const r of routes) {
      await page.goto(`${base}${r}`, { waitUntil: "load" });
      await page.waitForTimeout(200);
      const g = await page.evaluate((w) => ({
        sw: document.documentElement.scrollWidth,
        tabs: [...document.querySelectorAll(".lgl-tab")].filter((t) => t.checkVisibility()).filter((t) => { const b = t.getBoundingClientRect(); return b.left < -0.5 || b.right > w + 0.5; }).map((t) => t.textContent.trim()),
      }), w);
      if (g.sw > w) fails.push(`${r} at ${w}, 200% text: the page scrolls sideways (${g.sw} wide)`);
      if (g.tabs.length) fails.push(`${r} at ${w}, 200% text: tabs off the screen: ${g.tabs.join(", ")}`);
    }
    await ctx.close();
  }
  return fails;
}

/**
 * KD-269 (round 2E): with 100, 150 and 200% text on 320 and 390, every link and button of the top bar
 * lies inside the screen on every kind of page (the menu button was at 368 to 448 of 390 at 200%), and
 * the menu button is there.
 */
async function kd269(browser, base) {
  const fails = [];
  const routes = ["/", "/widgets", "/wallpapers", "/docs", "/docs/install", "/changelog", "/roadmap", "/terms", "/refund", "/privacy", "/download"];
  for (const w of [320, 390]) {
    for (const px of [16, 24, 32]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Page.setFontSizes", { fontSizes: { standard: px, fixed: Math.round((px * 13) / 16) } });
      for (const r of routes) {
        await page.goto(`${base}${r}`, { waitUntil: "load" });
        await page.waitForTimeout(200);
        const g = await page.evaluate((w) => {
          const nav = document.querySelector(".topnav");
          if (!nav) return { none: true };
          const out = [...nav.querySelectorAll("a, button")].filter((e) => e.checkVisibility()).map((e) => ({ name: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24), b: e.getBoundingClientRect() })).filter((x) => x.b.width > 0 && (x.b.left < -0.5 || x.b.right > w + 0.5)).map((x) => `"${x.name}" ${Math.round(x.b.left)} to ${Math.round(x.b.right)}`);
          const menu = nav.querySelector(".topnav-menu");
          return { out, menu: !!menu && menu.checkVisibility() };
        }, w);
        const at = `${r} at ${w}, ${Math.round((px / 16) * 100)}% text`;
        if (g.none) fails.push(`${at}: no top bar`);
        else {
          for (const o of g.out) fails.push(`${at}: ${o} of ${w}`);
          if (!g.menu) fails.push(`${at}: no menu button`);
        }
      }
      await ctx.close();
    }
  }
  return fails;
}

/**
 * Phone visitor pass (24 Dec): a phone fetches a Scene's hero file only when it is about to be seen.
 * A visitor who scrolls past the hero gets at most the one the hero's Scene loop shows next (the
 * idle prefetch fetched all seven), and touching a Scene key (Seven moods' cards on a phone) fetches
 * that Scene's file. On a laptop the idle prefetch stays.
 */
async function phonewalls(browser, base) {
  const fails = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const got = [];
  page.on("request", (r) => {
    const m = /\/wallpapers\/scenes\/([a-z]+)\/hero-/.exec(new URL(r.url()).pathname);
    if (m) got.push(m[1]);
  });
  await page.goto(`${base}/`, { waitUntil: "load" });
  // Reads down the page: Seven moods, past the hero. Sections build as they near the screen.
  await page.evaluate(() => document.getElementById("scenes")?.scrollIntoView());
  await page.waitForTimeout(8000);
  const seen = [...new Set(got)];
  if (seen.length > 1) fails.push(`390, scrolled past the hero: ${seen.length} Scene hero files fetched (${seen.join(", ")}), at most the loop's next one expected`);
  got.length = 0;
  const key = page.locator("#scenes button.md-card").nth(3);
  await key.waitFor({ state: "visible", timeout: 15000 });
  await key.tap();
  await page.waitForTimeout(2500);
  const after = [...new Set(got)];
  if (!after.length && !seen.length) fails.push("390: touching a Scene card fetched no hero file for it");
  if (after.length > 1) fails.push(`390: touching one Scene card fetched ${after.length} Scenes' files (${after.join(", ")})`);
  await ctx.close();
  return fails;
}

async function kd158(browser, base) {
  const fails = [];
  for (const w of [320, 360]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 700 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(`${base}/`, { waitUntil: "load" });
    await page.waitForTimeout(1200);
    for (const c of await heroControls(page)) if (c.l < 0 || c.r > w) fails.push(`${w} wide: "${c.name}" runs past the screen (${c.l} to ${c.r})`);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    if (sw > w) fails.push(`${w} wide: the page scrolls sideways (${sw})`);
    await ctx.close();
  }
  return fails;
}

const CHECKS = { kd010, kd011, kd012, kd013, kd014, kd015, hint, esc, kd031, loadscrim, kd059, kd154, kd155, kd157, kd158, kd191, kd269, phonewalls };

const only = val("only")?.split(",");
const base = arg("serve") ? await serve(Number(val("serve")) || 3418) : val("base") || "http://localhost:3412";
const browser = await chromium.launch(LAUNCH);
// --cpu=N (#40): every page with its CPU N times slower (Chrome's throttling), to find the checks
// that only pass on a fast machine before CI does. Checks that set their own rate keep theirs.
const CPU = Number(val("cpu") || 0);
if (CPU > 1) {
  const slow = async (page) => {
    try {
      const s = await page.context().newCDPSession(page);
      await s.send("Emulation.setCPUThrottlingRate", { rate: CPU });
    } catch {
      // A page closed at once: nothing to slow.
    }
  };
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...a) => {
    const c = await newContext(...a);
    c.on("page", slow);
    return c;
  };
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (...a) => {
    const p = await newPage(...a);
    await slow(p);
    return p;
  };
}
let failed = 0;
try {
  for (const [name, fn] of Object.entries(CHECKS)) {
    if (only && !only.includes(name)) continue;
    const t = Date.now();
    let fails;
    try {
      fails = await fn(browser, base);
    } catch (e) {
      fails = [`error: ${String(e?.message ?? e).split("\n")[0]}`];
    }
    const secs = Math.round((Date.now() - t) / 1000);
    if (fails.length) {
      failed++;
      console.log(`FAIL ${name} (${secs} s)`);
      for (const f of fails) console.log(`  ${f}`);
    } else console.log(`ok   ${name} (${secs} s)`);
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid);
}
process.exit(failed ? 1 : 0);

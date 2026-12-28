/**
 * Accessibility check (overnight round, owner): fails on
 *
 * 1. axe-core: any serious or critical violation (WCAG 2.0/2.1/2.2 A and AA plus axe's best
 *    practices). Colour contrast is left to scripts/contrast (it reads the real pixels behind
 *    the glass; axe can't). Moderate and minor issues are listed, not failed.
 * 2. Names: every dock tile and every widget face has an accessible name.
 * 3. Keyboard (KD-158: forward with Tab and back with Shift+Tab, no focused control may stop under the top bar): Tab reaches every visible control (one per roving group: radiogroup, tablist,
 *    toolbar, listbox, menu, grid), and each one is on screen and visibly focused when it gets
 *    focus (its own or a pseudo-element's outline, shadow, border or background changes).
 * 4. Menus and dialogs: every trigger that opens a menu or dialog (aria-haspopup, or a button
 *    that opens a [role=dialog]) moves focus inside it, keeps Tab inside a modal dialog,
 *    closes on Escape and gives focus back to the trigger.
 *
 *   node scripts/a11y/run.mjs --serve[=port] | --base=http://localhost:3000
 *     [--route=/,/widgets] [--quick] [--json=a11y-report.json]
 *
 * Pages: every route (scripts/contrast/routes.mjs) at 1440x900 light and dark and 390x844
 * light, before launch; the home page, /download, /pricing and /thanks after launch
 * (?checkout=1) at 1440 light.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverRoutes } from "../contrast/routes.mjs";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("a11y: Playwright is not installed (npm i --no-save playwright, or set NODE_PATH to a global install).");
  process.exit(2);
}
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const args = process.argv.slice(2);
const flag = (k) => {
  const a = args.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes("=") ? a.slice(a.indexOf("=") + 1) : true;
};

// ---- server ------------------------------------------------------------------------------
let server = null;
async function startServer(port) {
  const { spawn } = await import("node:child_process");
  server = spawn("npx", ["next", "start", "-p", String(port)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], detached: true });
  server.stderr.on("data", (d) => process.stderr.write(`[next] ${d}`));
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(base + "/robots.txt")).ok) return base;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("a11y: next start did not answer in 60 s");
}
const stopServer = () => {
  try {
    if (server) process.kill(-server.pid, "SIGTERM");
  } catch {}
};

let base = typeof flag("base") === "string" ? flag("base") : null;
if (flag("serve")) base = await startServer(typeof flag("serve") === "string" ? flag("serve") : 3418);
if (!base) {
  console.error("a11y: give --base=<url> or --serve[=port]");
  process.exit(2);
}

const ROUTES = typeof flag("route") === "string" ? flag("route").split(",") : discoverRoutes(ROOT);
const LAUNCH_ROUTES = ["/", "/download", "/pricing", "/thanks"].filter((r) => ROUTES.includes(r));
const jobs = [];
for (const route of ROUTES) {
  jobs.push({ route, w: 1440, h: 900, theme: "light", launched: false, keys: true });
  jobs.push({ route, w: 390, h: 844, theme: "light", launched: false, keys: true });
  if (!flag("quick")) jobs.push({ route, w: 1440, h: 900, theme: "dark", launched: false, keys: false });
}
for (const route of LAUNCH_ROUTES) jobs.push({ route, w: 1440, h: 900, theme: "light", launched: true, keys: true });
const jobName = (j) => `${j.route} ${j.w} ${j.theme}${j.launched ? " launched" : ""}`;

const fails = [];
const notes = [];
const counts = { pages: 0, axeNodes: 0, axeSerious: 0, stops: 0, triggers: 0 };
const fail = (j, kind, msg) => fails.push({ page: jobName(j), kind, msg });

// ---- in-page helpers (strings run in the page) --------------------------------------------
const PAGE_HELPERS = () => {
  window.__a11y = {
    visible(el) {
      if (!el.isConnected) return false;
      // A native control drawn by its sibling (an invisible range or checkbox over a custom
      // track or switch) is as visible as what draws it.
      if (el.matches("input[type=range], input[type=checkbox], input[type=radio]") && parseFloat(getComputedStyle(el).opacity) < 0.05) return el.parentElement ? this.visible(el.parentElement) : false;
      if (el.closest("[inert], [aria-hidden=true]")) return false;
      // Closed <details> (its content is content-visibility: hidden), display: none and friends.
      if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return false;
      if (el.closest("details:not([open])") && !el.closest("summary")) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return false;
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse" || parseFloat(cs.opacity) < 0.05) return false;
        if (cs.contentVisibility === "hidden") return false;
      }
      return true;
    },
    // What tells a sighted keyboard user where focus is: the element's and its pseudo-elements'
    // outline, box-shadow, border colour and background (and the same on its focus ring parent).
    sig(el) {
      const out = [];
      for (const pseudo of [null, "::before", "::after"]) {
        const cs = getComputedStyle(el, pseudo);
        out.push(cs.outlineStyle, cs.outlineWidth, cs.outlineColor, cs.outlineOffset, cs.boxShadow, cs.borderTopColor, cs.borderBottomColor, cs.backgroundColor, cs.backgroundImage.slice(0, 120), cs.textDecorationLine, cs.opacity, cs.content === "none" ? "" : cs.content);
      }
      for (const sib of [el.nextElementSibling, el.previousElementSibling]) {
        if (!sib) continue;
        const cs = getComputedStyle(sib);
        out.push(cs.outlineStyle, cs.outlineWidth, cs.boxShadow, cs.backgroundColor, cs.borderTopColor);
      }
      const p = el.parentElement;
      if (p) {
        const cs = getComputedStyle(p);
        out.push(cs.outlineStyle, cs.outlineWidth, cs.boxShadow, cs.backgroundColor);
      }
      return out.join("|");
    },
    label(el) {
      const t = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || el.getAttribute("alt") || "").replace(/\s+/g, " ").trim();
      const id = el.id ? `#${el.id}` : "";
      const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
      return `${el.tagName.toLowerCase()}${id}${cls} "${t.slice(0, 50)}"`;
    },
    controls() {
      const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex], [role=button], [role=link], [role=tab], [role=radio], [role=checkbox], [role=switch], [role=menuitem], [role=option], [role=slider], [contenteditable=true]';
      return [...document.querySelectorAll(sel)].filter((el) => {
        if (el.matches(":disabled, [aria-disabled=true]")) return false;
        if (el.matches("[tabindex]") && !el.matches(sel.replace("[tabindex], ", "")) && el.tabIndex < 0) return false; // a plain focus target (tabindex=-1), not a control
        if (el.closest("[data-a11y-skip]")) return false;
        return this.visible(el);
      });
    },
    roving(el) {
      return el.closest("[role=radiogroup], [role=tablist], [role=toolbar], [role=listbox], [role=menu], [role=menubar], [role=grid], [role=tree]");
    },
  };
};

async function settle(page) {
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(900);
  // Mount what loads on scroll, then come back to the top.
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 800) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(70);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
}

// ---- 1. axe -------------------------------------------------------------------------------
async function runAxe(page, j) {
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
      rules: { "color-contrast": { enabled: false }, "color-contrast-enhanced": { enabled: false } },
      resultTypes: ["violations"],
    });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ target: n.target.join(" "), why: (n.failureSummary || "").split("\n").slice(1, 2).join(" ").trim() })) }));
  });
  for (const v of res) {
    counts.axeNodes += v.nodes.length;
    const line = (n) => `${v.id} (${v.impact}): ${n.target} :: ${n.why || v.help}`;
    if (v.impact === "serious" || v.impact === "critical") {
      counts.axeSerious += v.nodes.length;
      for (const n of v.nodes) fail(j, "axe", line(n));
    }
    else for (const n of v.nodes.slice(0, 3)) notes.push(`${jobName(j)} ${line(n)}`);
  }
}

// ---- 2. names -------------------------------------------------------------------------------
async function checkNames(page, j) {
  const missing = await page.evaluate(() => {
    const out = [];
    // Named by its own label, or by the nearest labelled container that is the widget's own
    // (its card, tile or button), not a whole dock, list, menu or page region.
    const named = (el) => {
      const anc = el.closest("[aria-label], [aria-labelledby]");
      if (anc && !anc.matches("[role=toolbar], [role=list], [role=listbox], [role=menu], [role=navigation], nav, main, header, footer, [role=dialog], [role=region]:not(.kit-w)")) return true;
      const btn = el.closest("button, a[href], [role=button]");
      if (btn && btn.textContent.trim()) return true;
      return false;
    };
    // Dock tiles (the hero and Try it docks, the playground) and widget faces.
    for (const el of document.querySelectorAll('[data-k="widget"], [data-k="app"]')) if (window.__a11y.visible(el) && !named(el) && !el.querySelector("[aria-label], [aria-labelledby]")) out.push(`dock tile ${el.getAttribute("data-dock-item") || ""}`);
    for (const el of document.querySelectorAll(".wf, .kit-w")) {
      if (!window.__a11y.visible(el) || el.closest("[aria-hidden=true], [inert]")) continue;
      if (!named(el)) out.push(`widget ${el.getAttribute("data-widget") || el.className.toString().slice(0, 40)}`);
    }
    return [...new Set(out)];
  });
  for (const m of missing) fail(j, "name", `${m} has no accessible name`);
}

// ---- 3. keyboard -----------------------------------------------------------------------------
/**
 * KD-158: once the page has stopped scrolling, is the focused control under the top bar? Controls
 * in something fixed or sticky (the bar itself, the dock, a menu) don't scroll, so they are skipped.
 */
async function underBar(page) {
  // Quick look first: most stops don't scroll. Only a page still moving, or a control that looks
  // covered, waits for the scroll to settle and is looked at again.
  const quick = await page.evaluate(() => new Promise((done) => {
    const y0 = scrollY;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.activeElement, nav = document.querySelector(".topnav");
      if (!el || el === document.body || !nav) return done("clear");
      const r = el.getBoundingClientRect(), n = nav.getBoundingClientRect();
      const covered = r.top < n.bottom - 1 && r.bottom > n.top + 1;
      done(scrollY !== y0 || covered ? "look again" : "clear");
    }));
  }));
  if (quick === "clear") return null;
  // Wait for the scroll to settle: scrollY the same over three checks 60ms apart, at most 1.5s.
  await page.evaluate(() => new Promise((done) => {
    let last = -1, same = 0;
    const t0 = performance.now();
    const tick = () => {
      same = scrollY === last ? same + 1 : 0;
      last = scrollY;
      if (same >= 3 || performance.now() - t0 > 1500) return done();
      setTimeout(tick, 60);
    };
    tick();
  }));
  return page.evaluate(() => {
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    const nav = document.querySelector(".topnav");
    if (!el || el === document.body || !nav) return null;
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const pos = getComputedStyle(a).position;
      if (pos === "fixed" || pos === "sticky") return null;
    }
    const r = el.getBoundingClientRect(), n = nav.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    const covered = r.top < n.bottom - 1 && r.bottom > n.top + 1 && r.right > n.left && r.left < n.right;
    return covered ? `${window.__a11y.label(el)} (top ${Math.round(r.top)}, bar to ${Math.round(n.bottom)})` : null;
  });
}

/** KD-158: Shift+Tab back through the page from its end, as a visitor going back up would. */
async function checkBackwards(page, j) {
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    await page.keyboard.press("Shift+Tab");
    const id = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      return (el.__a11yBack ??= Math.random().toString(36).slice(2));
    });
    if (!id || seen.has(id)) break;
    seen.add(id);
    const bad = await underBar(page);
    if (bad) fail(j, "focus", `${bad} stops under the top bar going back with Shift+Tab`);
  }
}

async function checkKeyboard(page, j) {
  await page.mouse.move(1, 1);
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.scrollTo(0, 0);
  });
  const controls = await page.evaluateHandle(() => window.__a11y.controls());
  const total = await controls.evaluate((c) => c.length);
  const reached = new Set();
  const MAX = Math.min(600, total * 2 + 40);
  let first = null;
  for (let i = 0; i < MAX; i++) {
    await page.keyboard.press("Tab");
    // The browser scrolls a focused control into view (at once with reduced motion; give a smooth scroll time).
    await page.waitForFunction(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return true;
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    }, null, { timeout: 1200, polling: 50 }).catch(() => {});
    // Two frames for the page's own focus handling (a row revealing the item, a card lifting).
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const info = await page.evaluate(() => {
      let el = document.activeElement;
      while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
      if (!el || el === document.body) return null;
      if (!el.__a11yId) el.__a11yId = Math.random().toString(36).slice(2);
      const r = el.getBoundingClientRect();
      const onScreen = r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
      const vis = window.__a11y.visible(el);
      const focused = window.__a11y.sig(el);
      (window.__a11yFocusSig ??= new Map()).set(el, focused);
      return { id: el.__a11yId, label: window.__a11y.label(el), onScreen, vis };
    });
    if (!info) break;
    if (first === info.id) break; // wrapped around
    first ??= info.id;
    if (reached.has(info.id)) continue;
    reached.add(info.id);
    counts.stops++;
    if (!info.vis || !info.onScreen) fail(j, "focus", `${info.label} takes focus but is ${info.vis ? "off screen" : "invisible"}`);
    else {
      const bad = await underBar(page);
      if (bad) fail(j, "focus", `${bad} stops under the top bar going forward with Tab`);
    }
  }
  // Focus indicator: the focused look against the same element at rest.
  const noRing = await page.evaluate(() => {
    document.activeElement?.blur?.();
    const out = [];
    for (const [el, focused] of window.__a11yFocusSig ?? []) {
      if (!el.isConnected) continue;
      if (window.__a11y.sig(el) === focused) out.push(window.__a11y.label(el));
    }
    window.__a11yFocusSig = new Map();
    return out;
  });
  for (const l of noRing) fail(j, "focus", `${l} shows no visible focus`);
  // Reachability: every visible control, or one member of its roving group.
  const unreached = await controls.evaluate((list, ids) => {
    const got = new Set(ids);
    const groupsReached = new Set();
    for (const el of list) if (got.has(el.__a11yId)) { const g = window.__a11y.roving(el); if (g) groupsReached.add(g); }
    const out = [];
    for (const el of list) {
      if (!el.isConnected || !window.__a11y.visible(el) || got.has(el.__a11yId)) continue;
      const g = window.__a11y.roving(el);
      if (g && (groupsReached.has(g) || el.tabIndex < 0)) continue;
      out.push(window.__a11y.label(el));
    }
    return out;
  }, [...reached]);
  for (const l of unreached) fail(j, "keyboard", `${l} can't be reached with Tab`);
  // KD-158: last, as it scrolls rows back (a reachability count after it would see their arrows again).
  await checkBackwards(page, j);
}

// ---- 4. menus and dialogs ------------------------------------------------------------------
async function checkPopups(page, j) {
  const triggers = await page.evaluate(() =>
    [...document.querySelectorAll('[aria-haspopup]:not([aria-haspopup=false]), [aria-controls][aria-expanded="false"]')]
      .filter((el) => window.__a11y.visible(el) && !el.closest("[data-a11y-skip]"))
      .map((el, i) => {
        el.dataset.a11yTrigger = String(i);
        return { i, label: window.__a11y.label(el), popup: el.getAttribute("aria-haspopup") };
      }),
  );
  for (const t of triggers) {
    const sel = `[data-a11y-trigger="${t.i}"]`;
    const ok = await page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el || !window.__a11y.visible(el)) return false;
      el.scrollIntoView({ block: "center" });
      el.focus();
      return document.activeElement === el;
    }, sel);
    if (!ok) continue;
    counts.triggers++;
    await page.keyboard.press("Enter");
    await page.waitForTimeout(450);
    const st = await page.evaluate((s) => {
      const trig = document.querySelector(s);
      const dlg = [...document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open], [role=menu], [role=listbox]')].find((d) => window.__a11y.visible(d) && !d.contains(trig));
      const ae = document.activeElement;
      return { open: !!dlg, expanded: trig?.getAttribute("aria-expanded"), modal: !!dlg && (dlg.getAttribute("aria-modal") === "true" || dlg.matches("dialog:modal")), kind: dlg?.getAttribute("role") || dlg?.tagName.toLowerCase(), inside: !!dlg && dlg.contains(ae), name: dlg ? (dlg.getAttribute("aria-label") || dlg.getAttribute("aria-labelledby") || "") : "" };
    }, sel);
    if (!st.open) {
      // A disclosure (it opens a region in place) is fine; a popup that announced itself must open.
      if (t.popup && t.popup !== "false" && st.expanded !== "true") fail(j, "popup", `${t.label} says it opens a ${t.popup === "true" ? "menu" : t.popup} but nothing opened`);
      if (st.expanded === "true") {
        await page.keyboard.press("Escape").catch(() => {});
        await page.waitForTimeout(200);
      }
      continue;
    }
    if (!st.inside) fail(j, "popup", `${t.label} opens a ${st.kind} but focus stays outside it`);
    if (st.kind === "dialog" && !st.name) fail(j, "popup", `${t.label} opens a dialog with no accessible name`);
    if (st.modal) {
      let escaped = false;
      for (let k = 0; k < 25 && !escaped; k++) {
        await page.keyboard.press(k % 7 === 6 ? "Shift+Tab" : "Tab");
        escaped = await page.evaluate(() => {
          const d = [...document.querySelectorAll('[role=dialog][aria-modal=true], [role=alertdialog][aria-modal=true], dialog[open]')].find((x) => window.__a11y.visible(x));
          return !!d && !d.contains(document.activeElement);
        });
      }
      if (escaped) fail(j, "popup", `${t.label}: Tab leaves the open ${st.kind}`);
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const after = await page.evaluate((s) => {
      const trig = document.querySelector(s);
      const still = [...document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open], [role=menu], [role=listbox]')].some((d) => window.__a11y.visible(d) && !d.contains(trig));
      return { still, back: document.activeElement === trig || (trig && trig.contains(document.activeElement)) };
    }, sel);
    if (after.still) {
      fail(j, "popup", `${t.label}: Escape doesn't close its ${st.kind}`);
      await page.reload({ waitUntil: "load" });
      await page.addInitScript(PAGE_HELPERS);
      await page.evaluate(PAGE_HELPERS);
      await settle(page);
      return checkPopupsRest(page, j, triggers, t.i);
    }
    if (!after.back) fail(j, "popup", `${t.label}: focus doesn't come back to it after Escape`);
  }
}
// After a reload the trigger numbering is redone; the remaining ones are skipped (the failure is already listed).
async function checkPopupsRest() {}

// ---- run ------------------------------------------------------------------------------------
const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
const t0 = Date.now();
try {
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.w, height: j.h }, colorScheme: j.theme, reducedMotion: "reduce", deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 160)));
    await page.addInitScript(PAGE_HELPERS);
    try {
      await page.goto(`${base}${j.route}${j.launched ? "?checkout=1" : ""}`, { waitUntil: "load", timeout: 90_000 });
      await settle(page);
      counts.pages++;
      await runAxe(page, j);
      await checkNames(page, j);
      if (j.keys) {
        await checkKeyboard(page, j);
        await checkPopups(page, j);
      }
    } catch (e) {
      fail(j, "error", String(e.message).split("\n")[0].slice(0, 200));
    }
    for (const e of errors) notes.push(`${jobName(j)} page error: ${e}`);
    await ctx.close();
    process.stdout.write(`.`);
  }
} finally {
  await browser.close();
  stopServer();
}

// One line per distinct failure (the same control on many pages is listed once, with its pages).
const byMsg = new Map();
for (const f of fails) {
  const k = `[${f.kind}] ${f.msg}`;
  if (!byMsg.has(k)) byMsg.set(k, []);
  byMsg.get(k).push(f.page);
}
const line = `A11y: ${counts.pages} pages, ${counts.axeNodes} axe findings (${counts.axeSerious} serious or critical), ${counts.stops} focus stops, ${counts.triggers} menus and dialogs; ${byMsg.size} distinct failures in ${fails.length} places (${Math.round((Date.now() - t0) / 1000)} s).`;
console.log("\n" + line);
for (const [k, pages] of byMsg) console.log(`  ${k}  <- ${pages.slice(0, 3).join("; ")}${pages.length > 3 ? ` and ${pages.length - 3} more` : ""}`);
if (notes.length) {
  console.log(`Noted, not failed (${notes.length}):`);
  for (const n of [...new Set(notes)].slice(0, 40)) console.log(`  ${n}`);
}
if (typeof flag("json") === "string") writeFileSync(flag("json"), JSON.stringify({ line, counts, fails, notes }, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) {
  const md = [`## Accessibility`, line, "", ...[...byMsg].slice(0, 200).map(([k, p]) => `- ${k.replace(/\|/g, "\\|")} (${p.length} page${p.length === 1 ? "" : "s"})`)].join("\n");
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n", { flag: "a" });
}
process.exit(fails.length ? 1 : 0);

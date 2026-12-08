// Round 16, hero desk cards: the spacing test's own measure() (scripts/widget-spacing.mjs, read
// from its source so the rules are the same) run on the live hero, not the audit sheet: each
// #top .kit-w card is tagged like an audit tile and measured in place, at 1440x900, 1920x1080,
// 1366x768 and 390x844, in the Desktop, Game and Create Scenes, normal and slack 0.02em.
// Usage: PORT=3398 node hero-spacing.mjs   (from the repo root or anywhere; headless Chromium)
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../../..");
const require = createRequire(resolve(root, "package.json"));
const { chromium } = require("playwright");
const src = readFileSync(resolve(root, "scripts/widget-spacing.mjs"), "utf8");
const measureSrc = src.slice(src.indexOf("function measure()"), src.indexOf("/* ---------- Run ---------- */"));
const PORT = process.env.PORT || 3398;
const SIZES = [[1440, 900], [1920, 1080], [1366, 768], [390, 844]];
const SCENES = [[0, "desktop"], [2, "game"], [7, "create"]];
const SLACK = ".wf .wf-text, .wf .wf-head-title, .wf .wf-chip { letter-spacing: 0.02em !important; }";

const b = await chromium.launch();
let failed = 0;
let checked = 0;
for (const [w, h] of SIZES) {
  for (const [k, name] of SCENES) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const p = await c.newPage();
    await p.route("**/api.open-meteo.com/**", (r) => r.abort());
    await p.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
    await p.waitForTimeout(2200);
    if (k) {
      await p.keyboard.press(`Alt+${k}`);
      await p.waitForTimeout(1500);
    }
    await p.evaluate(() => document.fonts.ready);
    for (const slack of [null, SLACK]) {
      const tag = slack ? await p.addStyleTag({ content: slack }) : null;
      await p.waitForTimeout(150);
      const results = await p.evaluate((code) => {
        for (const el of document.querySelectorAll("[data-audit-tile]")) el.removeAttribute("data-audit-tile");
        for (const el of document.querySelectorAll("#top .kit-w")) {
          if (!el.getBoundingClientRect().width) continue;
          const f = el.querySelector(":scope > .wf");
          Object.assign(el.dataset, { auditTile: "", widget: el.getAttribute("aria-label"), size: f?.dataset.size || "?", tone: el.dataset.legInk || "?", migrated: "" });
        }
        const measure = new Function(`${code}; return measure;`)();
        return measure().results;
      }, measureSrc);
      for (const r of results) {
        checked++;
        if (r.fails.length) failed++;
        console.log(`${w}x${h} ${name} ${slack ? "slack 0.02em" : "normal"} ${r.widget} ${r.size} (ink ${r.tone}): ${r.fails.length ? r.fails.map((f) => `[${f.check}] ${f.msg}`).join("; ") : "ok"}`);
      }
      if (tag) await tag.evaluate((el) => el.remove());
    }
    await c.close();
  }
}
await b.close();
console.log(`Hero desk cards in place: ${checked} checked, ${failed} failed.`);
process.exit(failed ? 1 : 0);

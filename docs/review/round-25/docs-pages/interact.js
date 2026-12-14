/* eslint-disable @typescript-eslint/no-require-imports -- a plain Node script */
// Round 25: the Docs search by keyboard, and the phone menu. node interact.js <outDir> [base]
const { chromium } = require("playwright");

const out = process.argv[2] || ".";
const base = process.argv[3] || "http://localhost:3413";
const ok = (cond, msg) => console.log(cond ? "PASS" : "FAIL", msg);

(async () => {
  const browser = await chromium.launch();

  // Search on the landing page: "/" focuses, typing shows results, arrows move, Enter opens.
  let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  let page = await ctx.newPage();
  await page.goto(`${base}/docs`, { waitUntil: "networkidle" });
  await page.keyboard.press("/");
  ok(await page.evaluate(() => document.activeElement?.getAttribute("role") === "combobox"), "/ focuses the search");
  await page.keyboard.type("license");
  await page.waitForTimeout(150);
  const hits = await page.$$eval("[role=option]", (els) => els.map((e) => e.textContent));
  ok(hits.length > 0, `results for "license": ${hits.length} (${hits.join(" | ")})`);
  ok((await page.getAttribute("[role=combobox]", "aria-expanded")) === "true", "aria-expanded is true with results");
  await page.screenshot({ path: `${out}/search-results-1440.png`, clip: { x: 0, y: 380, width: 1440, height: 420 } });
  await page.keyboard.press("ArrowDown");
  const sel = await page.$eval("[role=option][aria-selected=true]", (e) => e.textContent);
  ok(sel === hits[1], `ArrowDown moves to the second result (${sel})`);
  const href = await page.$eval("[role=option][aria-selected=true]", (e) => e.getAttribute("href"));
  await page.keyboard.press("Enter");
  await page.waitForURL((u) => u.pathname + u.hash === href, { timeout: 5000 }).catch(() => {});
  ok(new URL(page.url()).pathname + new URL(page.url()).hash === href, `Enter opens ${href}`);

  // A word only in a section opens the guide at that heading.
  await page.goto(`${base}/docs`, { waitUntil: "networkidle" });
  await page.click("[role=combobox]");
  await page.keyboard.type("anonymous device");
  await page.waitForTimeout(150);
  const deep = await page.$$eval("[role=option]", (els) => els.map((e) => e.getAttribute("href")));
  ok(deep.some((h) => h.includes("#")), `section hits link to a heading: ${deep.join(", ")}`);
  await page.keyboard.press("Escape");
  ok((await page.inputValue("[role=combobox]")) === "", "Escape clears the box");
  await page.keyboard.press("Escape");
  ok(await page.evaluate(() => document.activeElement?.getAttribute("role") !== "combobox"), "a second Escape leaves it");
  await page.click("[role=combobox]");
  await page.keyboard.type("zzzz");
  await page.waitForTimeout(150);
  ok(await page.isVisible(".doc-search-none"), "no results shows the empty line");
  await ctx.close();

  // Guide page: sidebar search and the section marked while reading.
  ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page = await ctx.newPage();
  await page.goto(`${base}/docs/install#let-it-finish`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const on = await page.$eval(".doc-nav-card .is-section.is-on", (e) => e.textContent).catch(() => "");
  ok(on === "Let it finish", `nav marks the section in view (${on})`);
  await page.click(".doc-side [role=combobox]");
  await page.keyboard.type("Alt+0");
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${out}/search-guide-1440.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });
  await ctx.close();

  // Phone menu, before and after launch, and the guide's folded nav.
  for (const q of ["", "?checkout=1"]) {
    ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    page = await ctx.newPage();
    await page.goto(`${base}/docs/install${q}`, { waitUntil: "networkidle" });
    await page.click("button.topnav-menu");
    await page.waitForTimeout(300);
    const items = await page.$$eval(".menu-sheet a, .menu-sheet button", (els) => els.map((e) => e.textContent.trim()));
    ok(items.includes("Docs") && items.includes("Changelog") && items.includes("Roadmap"), `menu ${q || "before launch"}: ${items.join(", ")}`);
    await page.screenshot({ path: `${out}/menu-390${q ? "-after" : ""}.png`, clip: { x: 0, y: 0, width: 390, height: 560 } });
    await page.keyboard.press("Escape");
    if (!q) {
      await page.click(".doc-nav-fold summary");
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${out}/fold-390.png`, fullPage: false });
    }
    await ctx.close();
  }
  await browser.close();
})();

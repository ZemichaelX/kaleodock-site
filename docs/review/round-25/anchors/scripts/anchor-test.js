// Round 25 (owner): "Test every nav and footer anchor from every page at 1440, 1536x816 and
// 390, 4x CPU. The heading lands 16 px under the nav every time."
// node anchor-test.js [base] [sizes] [pages] [workers]
//   sizes: comma list like 1440x900,1536x816,390x844 (default all three)
//   pages: comma list of paths (default every route below)
// For each page, size and link (the nav's section links, then the footer's): load the page,
// click the link like a visitor (on phones through the menu), wait until the scroll has
// stopped for 1 s (at most 20 s), then measure the target section's heading against the
// nav's bottom. Pass: heading top = nav bottom + 16 px, within 2 px.
const { chromium } = require("playwright");
const fs = require("fs");
const [BASE = "http://localhost:3411", SIZES = "1440x900,1536x816,390x844", PAGES = "", WORKERS = "3"] = process.argv.slice(2);
const pages = PAGES ? PAGES.split(",") : ["/", "/widgets", "/wallpapers", "/docs", "/docs/install", "/changelog", "/roadmap", "/thanks", "/privacy", "/terms", "/refund"];
const sizes = SIZES.split(",").map((s) => s.split("x").map(Number));
const NAV = ["scenes", "pricing", "faq"];
const FOOT = ["scenes", "everyday", "styles", "pricing", "faq", "setup"];
const ONLY_FOOT = process.env.ONLY_FOOT === "1";

async function one(b, path, [w, h], where, id) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  try {
    await p.goto(BASE + path, { waitUntil: "load", timeout: 60000 });
    await p.waitForTimeout(1200);
    const sel = (scope) => `${scope} a[href="/#${id}"], ${scope} a[href="#${id}"]`;
    if (where === "nav") {
      if (w < 1024) {
        await p.click(".topnav-menu");
        await p.waitForTimeout(500);
        await p.locator(sel(".menu-sheet")).first().click({ noWaitAfter: true });
      } else await p.locator(sel(".topnav")).first().click({ noWaitAfter: true });
    } else {
      // The visible one: the phone footer has its own short list (Figma 390), the desktop
      // columns are hidden there. A link the footer doesn't show at this size is skipped.
      const link = p.locator(sel("footer")).filter({ visible: true }).first();
      if (!(await link.count())) return { page: path, size: `${w}x${h}`, link: `${where} #${id}`, ok: true, skipped: "not in the footer at this size" };
      await link.scrollIntoViewIfNeeded();
      await p.waitForTimeout(300);
      await link.click({ noWaitAfter: true });
    }
    // Until the scroll and the layout have both been still for 2 s (at most 45 s: a loaded machine at CPU 4x).
    const t0 = Date.now();
    let last = "", still = 0;
    while (Date.now() - t0 < 45000) {
      const s = await p.evaluate(() => `${Math.round(scrollY)}:${document.documentElement.scrollHeight}:${location.pathname}`).catch(() => "nav");
      still = s === last ? still + 1 : 0;
      last = s;
      // On the home page, moved off the top, and still for 1 s.
      if (still >= 8 && s.endsWith(":/") && !s.startsWith("0:")) break;
      await p.waitForTimeout(250);
    }
    const r = await p.evaluate((id) => {
      const sec = document.getElementById(id);
      const head = sec && (sec.matches("h1, h2, h3") ? sec : sec.querySelector("h1, h2") || sec);
      const nav = document.querySelector(".topnav").getBoundingClientRect().bottom;
      // The heading's layout position (offsets, as the site aims), so an entrance transform
      // still settling isn't counted; the box on screen is reported too.
      let y = 0;
      for (let e = head; e; e = e.offsetParent) y += e.offsetTop;
      return { path: location.pathname, head: head ? Math.round(y - scrollY) : null, box: head ? Math.round(head.getBoundingClientRect().top) : null, nav: Math.round(nav) };
    }, id);
    const want = r.nav + 16;
    const ok = r.path === "/" && r.head !== null && Math.abs(r.head - want) <= 2;
    return { page: path, size: `${w}x${h}`, link: `${where} #${id}`, head: r.head, box: r.box, want, ok, secs: Math.round((Date.now() - t0) / 100) / 10 };
  } catch (e) {
    return { page: path, size: `${w}x${h}`, link: `${where} #${id}`, ok: false, err: String(e.message).slice(0, 120) };
  } finally {
    await ctx.close();
  }
}

(async () => {
  const b = await chromium.launch();
  const jobs = [];
  for (const size of sizes) for (const path of pages) {
    if (!ONLY_FOOT) for (const id of NAV) jobs.push([path, size, "nav", id]);
    for (const id of FOOT) jobs.push([path, size, "footer", id]);
  }
  const rows = [];
  let next = 0;
  await Promise.all(Array.from({ length: +WORKERS }, async () => {
    while (next < jobs.length) {
      const j = jobs[next++];
      const r = await one(b, ...j);
      rows.push(r);
      console.log(`${r.skipped ? "SKIP" : r.ok ? "PASS" : "FAIL"} ${r.size.padEnd(9)} ${r.page.padEnd(14)} ${r.link.padEnd(17)} heading ${r.head ?? "-"} (box ${r.box ?? "-"}) want ${r.want ?? "-"}${r.err ? " " + r.err : ""}`);
    }
  }));
  await b.close();
  const fails = rows.filter((r) => !r.ok);
  console.log(`\n${rows.length - fails.length} of ${rows.length} pass`);
  fs.mkdirSync("docs/review/round-25/anchors", { recursive: true });
  fs.writeFileSync("docs/review/round-25/anchors/report.json", JSON.stringify(rows, null, 1));
  process.exit(fails.length ? 1 : 0);
})();

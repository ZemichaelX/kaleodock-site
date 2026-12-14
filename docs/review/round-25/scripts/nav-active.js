// Round 25: the nav's active link. For each case: which link is marked (aria-current), and,
// from the screenshot's pixels, the text's contrast on the pill and the pill edge's contrast
// against the glass right outside it. Also checks the link row doesn't move when the mark
// changes (no layout shift).
// node docs/review/round-25/scripts/nav-active.js [base] [outDir]
const { chromium } = require("playwright");
const fs = require("fs");
const { execFileSync } = require("child_process");
const BASE = process.argv[2] || "http://localhost:3411";
const OUT = process.argv[3] || "docs/review/round-25/nav-active";
fs.mkdirSync(OUT, { recursive: true });

const CASES = [
  { name: "widgets", path: "/widgets" },
  { name: "wallpapers", path: "/wallpapers" },
  { name: "docs-guide", path: "/docs/install" },
  { name: "changelog", path: "/changelog" },
  { name: "home-hero", path: "/", section: null },
  { name: "home-scenes", path: "/", section: "#scenes" },
  { name: "home-widgets", path: "/", section: "#widgets" },
  { name: "home-pricing", path: "/", section: "#pricing" },
  { name: "home-faq", path: "/", section: "#faq" },
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const rows = [];
  for (const c of CASES) {
    await p.goto(BASE + c.path + (c.path === "/" ? "?nogl=1" : ""), { waitUntil: "networkidle" });
    if (c.section) {
      for (let i = 0; i < 80 && !(await p.locator(c.section).count()); i++) {
        await p.mouse.wheel(0, 900);
        await p.waitForTimeout(100);
      }
      // Put the section's top a little above the screen's middle.
      await p.evaluate((s) => {
        const el = document.querySelector(s);
        window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.3);
      }, c.section);
    }
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const a = document.querySelector(".nav-links a[aria-current]");
      const pill = document.querySelector(".nav-pill");
      const row = [...document.querySelectorAll(".nav-links a")].map((x) => Math.round(x.getBoundingClientRect().left)).join(",");
      if (!a) return { marked: null, row };
      const q = a.getBoundingClientRect();
      const pq = pill.getBoundingClientRect();
      return {
        marked: a.textContent.trim(),
        aria: a.getAttribute("aria-current"),
        row,
        ink: document.querySelector(".topnav").dataset.legInk,
        pillOn: pill.hasAttribute("data-on"),
        aligned: Math.abs(pq.left - q.left) < 1 && Math.abs(pq.width - q.width) < 1,
        box: { x: q.left, y: q.top, w: q.width, h: q.height },
      };
    });
    if (r.box) {
      const file = `${OUT}/${c.name}.png`;
      await p.screenshot({ path: file, clip: { x: r.box.x - 12, y: r.box.y - 8, width: r.box.w + 24, height: r.box.h + 16 } });
      // Pixel contrast, measured in Python (scripts dir: nav-contrast.py).
      const out = execFileSync("python3", ["-I", __dirname + "/nav-contrast.py", file, "12", "8", String(Math.round(r.box.w)), String(Math.round(r.box.h))]).toString().trim();
      r.contrast = out;
    }
    delete r.box;
    rows.push({ case: c.name, ...r });
    console.log(c.name.padEnd(14), JSON.stringify(r));
  }
  await b.close();
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(rows, null, 1));
})();

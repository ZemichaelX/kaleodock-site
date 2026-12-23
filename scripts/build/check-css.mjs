// Stale stylesheet guard: run after `next build` (package.json "build", vercel.json, CI's build job).
//
// Why (PR #40, 23 Dec 2026): Vercel restores .next/cache before every build, and Turbopack's build
// cache (on by default since Next 16.4) handed a new commit the CSS of an earlier build. The page's
// HTML was new and its stylesheet was not: the preview of 91c4a3a had no .skip-link and no
// .hero-col-box, and production (5c9af6c) still served the stylesheet of af8848e, without
// .hero-xfade and .edit-badge. next.config.ts now turns that cache off; this guard makes sure a
// stale stylesheet can never go live again, whatever the cause.
//
// It fails the build unless the CSS that was built:
// 1. carries this commit's source stamp: the hash of src/app/globals.css that next.config.ts
//    writes to src/app/css-stamp.css (imported by globals.css) before every build. Catches a stale
//    globals.css even when only a value changed.
// 2. has every class selector of every stylesheet in src (globals.css, tone.css and the
//    section stylesheets), so a stale or dropped file anywhere is caught too.
//
//   node scripts/build/check-css.mjs [--next=.next]
import fs from "node:fs";
import path from "node:path";
import { cssStamp } from "./css-stamp.mjs";

const root = process.cwd();
const nextDir = path.resolve(root, process.argv.find((a) => a.startsWith("--next="))?.slice(7) ?? ".next");

function walk(dir, test, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, test, out);
    else if (test(p)) out.push(p);
  }
  return out;
}

// The class names a stylesheet's selectors use (not its values: a url(x.webp) is not a class).
function selectorClasses(css) {
  const text = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  const names = new Set();
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") {
      const prelude = text.slice(start, i).trim();
      if (!prelude.startsWith("@")) {
        for (const m of prelude.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) names.add(m[1]);
      }
      start = i + 1;
    } else if (ch === "}" || ch === ";") {
      start = i + 1;
    }
  }
  return names;
}

const built = walk(path.join(nextDir, "static"), (p) => p.endsWith(".css"));
if (!built.length) {
  console.error(`[css] no CSS under ${path.relative(root, nextDir)}/static: run next build first.`);
  process.exit(1);
}
const out = built.map((p) => fs.readFileSync(p, "utf8")).join("\n");
const problems = [];

// 1. The source stamp.
const stamp = cssStamp(root);
if (!out.includes(stamp)) {
  const seen = out.match(/--kd-css-stamp:\s*"?([0-9a-f]{16})/)?.[1];
  problems.push(
    seen
      ? `source stamp: the built CSS is from globals.css ${seen}, this commit's is ${stamp}`
      : `source stamp: ${stamp} (this commit's globals.css) is not in the built CSS`,
  );
}

// 2. Every class selector of every stylesheet in src.
const sources = walk(path.join(root, "src"), (p) => p.endsWith(".css") && path.basename(p) !== "css-stamp.css");
for (const file of sources) {
  const missing = [...selectorClasses(fs.readFileSync(file, "utf8"))].filter(
    (c) => !new RegExp(`\\.${c.replace(/[-]/g, "\\-")}(?![\\w-])`).test(out),
  );
  if (missing.length) {
    problems.push(
      `${path.relative(root, file)}: ${missing.length} class selector(s) not in the built CSS: ${missing.slice(0, 12).map((c) => "." + c).join(" ")}${missing.length > 12 ? " ..." : ""}`,
    );
  }
}

if (problems.length) {
  console.error("[css] Stale stylesheet: the CSS this build produced is not from this commit's source.");
  for (const p of problems) console.error(`[css]   ${p}`);
  console.error("[css] Build stopped so it can't go live. Delete .next/cache and build again.");
  process.exit(1);
}
console.log(`[css] OK: stamp ${stamp}, every class selector of ${sources.length} stylesheets is in the ${built.length} built CSS files.`);

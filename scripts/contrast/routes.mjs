/**
 * The routes the contrast and overflow checks visit, read from the app itself so the
 * list never drifts: every src/app/** /page.tsx (route groups and private folders
 * dropped), with the one dynamic route, /docs/[guide], expanded from the guide files
 * in src/content/docs/*.mdx (the slug is the file name, as in src/content/docs/index.ts).
 *
 * Skipped: /dev/* (internal audit pages, not shipped to visitors) and any other dynamic
 * route this file does not know how to expand (it throws, so a new one is noticed).
 */
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SKIP_PREFIXES = ["/dev"];

/** Expanders for dynamic segments: the route pattern to its concrete paths. */
const EXPAND = {
  "/docs/[guide]": (root) =>
    readdirSync(join(root, "src/content/docs"))
      .filter((f) => f.endsWith(".mdx"))
      .map((f) => `/docs/${f.slice(0, -4)}`)
      .sort(),
};

function pages(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === "api" || name.startsWith("_")) continue;
      pages(p, out);
    } else if (/^page\.(tsx|ts|jsx|js|mdx)$/.test(name)) out.push(p);
  }
  return out;
}

export function discoverRoutes(root = process.cwd()) {
  const app = join(root, "src/app");
  const routes = [];
  for (const file of pages(app)) {
    const segs = relative(app, file).split(sep).slice(0, -1).filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith("@"));
    const route = "/" + segs.join("/");
    if (SKIP_PREFIXES.some((p) => route === p || route.startsWith(p + "/"))) continue;
    if (route.includes("[")) {
      const ex = EXPAND[route];
      if (!ex) throw new Error(`contrast routes: no expander for the dynamic route ${route} (add one in scripts/contrast/routes.mjs)`);
      routes.push(...ex(root));
    } else routes.push(route);
  }
  // Home first, then alphabetical: the order shards and reports use.
  return [...new Set(routes)].sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)));
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(discoverRoutes().join("\n"));

#!/usr/bin/env node
/**
 * Kitset icons (round 35): builds src/components/icons/kitset/ from the Design handoff in
 * assets/kitset/ (svg/kitset-<name>-<style>-<size>.svg, mapping.json). Run it again after a
 * re-copy of any SVG: `node scripts/kitset/build.mjs`.
 *
 * - One module per icon, style and box (kitset/KitAdd16.ts, KitPlaySolid20.ts, ...), each with only
 *   its own drawing, so a page loads just what it shows. Import each from its own file:
 *   `import { KitAdd16 } from "@/components/icons/kitset/KitAdd16"`. (One module of all 191 put every
 *   icon on every page; one per icon with its three drawings added 86 KB gzip to /widgets.)
 * - The drawing is made for its box (16, 20, 24): a call site whose width falls in another box
 *   imports that box's module (up to 17 px the 16, up to 21 px the 20, else the 24). Strokes never
 *   scale (vector-effect: non-scaling-stroke), so they stay 1.25 px (16) or 1.5 px (20, 24); fills
 *   scale with the size.
 * - Other sizes the code names (KitAdd12, KitFolder32) draw the nearest box's drawing at that size.
 * - Every path is currentColor; the svg's colour is var(--kd-icon-color), else the ink around it.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("../../", import.meta.url).pathname;
const KIT = join(ROOT, "assets/kitset");
const OUT = join(ROOT, "src/components/icons/kitset");
const SIZES = [16, 20, 24];

const pascal = (s) => s.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const compName = (name, style) => `Kit${pascal(name)}${style === "line" ? "" : pascal(style)}`;

// Every icon and style the mapping and the tray states name, plus the ones the code asks for.
const mapping = JSON.parse(readFileSync(join(KIT, "mapping.json"), "utf8"));
const wanted = new Map();
const want = (name, style) => wanted.set(compName(name, style), { name, style });
for (const e of Object.values(mapping.fluent)) want(e.kitset, e.style);
for (const group of Object.values(mapping.tray_states)) for (const e of Object.values(group)) if (e && e.kitset) want(e.kitset, e.style);
// file-text is the 16 px stand-in for file-pdf (README).
want("file-text", "line");

// Names the code uses (src/**): Kit<Base> and Kit<Base><size>.
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(tsx?|mjs)$/.test(f.name) && !p.startsWith(OUT + "/")) files.push(p);
  }
};
walk(join(ROOT, "src"));
const used = new Set();
for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/\bKit[A-Z][A-Za-z0-9]*\b/g)) used.add(m[0]);
const available = new Set(readdirSync(join(KIT, "svg")));
// An unmapped name the code asks for, e.g. KitChevronDown16: looked up in the library itself.
for (const u of used) {
  const m = /^Kit([A-Z][A-Za-z0-9]*?)(Solid|Twotone)?(\d{2})?$/.exec(u);
  if (!m) continue;
  const base = compName(m[1].replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Za-z])(\d)/g, "$1-$2").toLowerCase(), (m[2] || "line").toLowerCase());
  if (wanted.has(base)) continue;
  const name = m[1].replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Za-z])(\d)/g, "$1-$2").toLowerCase();
  const style = (m[2] || "line").toLowerCase();
  if (available.has(`kitset-${name}-${style}-16.svg`)) want(name, style);
}

/**
 * One SVG file as a list of shapes, [opacity, d, stroke width (0: none), filled, even-odd]. Kitset
 * draws with six attribute patterns only: round-capped, round-joined currentColor strokes, and
 * currentColor fills (some even-odd), either at full opacity or in a 50% layer.
 *
 * Round 44: a file may set its paint on the <svg> itself (each path inherits it), mark its light
 * layer with stroke-opacity or fill-opacity, and be drawn on the 24 grid at every size (fps and
 * pin-off; temperature-celsius at 20 and 24). Such a file returns its grid (vb), and its strokes are
 * the box's own: 1.25 px at 16, 1.5 px at 20 and 24 (the file's 1.5 is the 24 grid's master weight).
 */
function parse(file, box) {
  const src = readFileSync(join(KIT, "svg", file), "utf8");
  const out = [];
  const attrs = (s) => Object.fromEntries([...s.matchAll(/([A-Za-z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const root = attrs(/<svg([^>]*)>/.exec(src)[1]);
  const vb = Number((root.viewBox ?? `0 0 ${box} ${box}`).split(/\s+/)[2]);
  const inherit = Object.fromEntries(["stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill"].filter((k) => root[k] !== undefined).map((k) => [k, root[k]]));
  let group = 1;
  for (const m of src.matchAll(/<g([^>]*)>|<\/g>|<path([^>]*)\/>/g)) {
    if (m[0] === "</g>") group = 1;
    else if (m[1] !== undefined) group = Number(attrs(m[1]).opacity ?? 1);
    else {
      const a = { ...inherit, ...attrs(m[2]) };
      if (a.stroke === "none") delete a.stroke;
      if (a.stroke && (a.stroke !== "currentColor" || a["stroke-linecap"] !== "round" || a["stroke-linejoin"] !== "round")) throw new Error(`${file}: stroke`);
      if (a.fill && a.fill !== "none" && a.fill !== "currentColor") throw new Error(`${file}: fill ${a.fill}`);
      const o = group * Number(a.opacity ?? 1) * Number((a.stroke ? a["stroke-opacity"] : a["fill-opacity"]) ?? 1);
      let sw = a.stroke ? Number(a["stroke-width"]) : 0;
      if (sw && vb !== box) sw = Math.round(((box === 16 ? 1.25 : 1.5) * sw) / 1.5 * 1000) / 1000;
      out.push([o, a.d, sw, a.fill === "currentColor" ? 1 : 0, a["fill-rule"] === "evenodd" ? 1 : 0]);
    }
  }
  return { shapes: out, vb };
}

const core = [];
core.push(`/* eslint-disable */
// Generated by scripts/kitset/build.mjs from assets/kitset (Kitset, the owner's icon set). Do not edit.
// No hooks: usable from server and client components alike.

import { createElement, type CSSProperties, type SVGProps } from "react";

export type Shape = [opacity: number, d: string, stroke: number, filled: 0 | 1, evenOdd: 0 | 1];
export type KitProps = Omit<SVGProps<SVGSVGElement>, "ref"> & { size?: number; primaryFill?: string };
export type KitIcon = (p: KitProps) => ReturnType<typeof createElement>;

/** The drawing made for a box: 16 up to 17 px, 20 up to 21 px, else 24. */
export const drawingFor = (px: number): 16 | 20 | 24 => (px <= 17 ? 16 : px <= 21 ? 20 : 24);

/**
 * One drawing (made for \`box\`) at \`at\` px unless the call site sets a size or a width. Strokes
 * never scale (non-scaling-stroke); fills scale with the box.
 */
export function draw(shapes: Shape[], box: 16 | 20 | 24, at: number, { size, style, className, primaryFill, ...rest }: KitProps, name?: string, grid: number = box): ReturnType<typeof createElement> {
  const w = typeof style?.width === "number" ? style.width : undefined;
  const px = size ?? w ?? at;
  // primaryFill (a gradient, the desktop's colour icons): the paint itself, in place of currentColor.
  const ink = primaryFill ?? "currentColor";
  const kids = shapes.map(([o, path, sw, filled, eo], i) => {
    const p = createElement("path", {
      key: i,
      d: path,
      fill: filled ? ink : "none",
      fillRule: eo ? "evenodd" : undefined,
      ...(sw ? { stroke: ink, strokeWidth: sw, strokeLinecap: "round", strokeLinejoin: "round", vectorEffect: "non-scaling-stroke" } : null),
    });
    return o === 1 ? p : createElement("g", { key: i, opacity: o }, p);
  });
  // A drawing on another grid (round 44: the 24 grid at 16 and 20) is fitted to the box; its strokes don't scale.
  const body = grid === box ? kids : [createElement("g", { key: "g", transform: \`scale(\${box / grid})\` }, kids)];
  const css: CSSProperties = { color: "var(--kd-icon-color, currentColor)", flexShrink: 0, ...style };
  return createElement(
    "svg",
    { width: px, height: px, viewBox: \`0 0 \${box} \${box}\`, fill: "none", "aria-hidden": true, focusable: false, "data-kit": name, ...rest, className: className ? \`kit \${className}\` : "kit", style: css },
    body,
  );
}
`);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "core.ts"), core.join("\n") + "\n");
const comps = [...wanted.entries()].sort(([a], [b]) => a.localeCompare(b));
const boxOf = (z) => (z <= 17 ? 16 : z <= 21 ? 20 : 24);
let nmod = 0;
for (const [cn, { name, style }] of comps) {
  // One module per box, with only that box's drawing: a page loads just the drawings it shows.
  for (const s of SIZES) {
    const f = `kitset-${name}-${style}-${s}.svg`;
    if (!available.has(f)) throw new Error(`missing ${f}`);
    const { shapes, vb } = parse(f, s);
    const g = vb === s ? "" : `, ${vb}`;
    const out = [`// Generated by scripts/kitset/build.mjs from assets/kitset. Do not edit.`, `import { draw, type KitIcon, type Shape } from "./core";`, ``, `export const D: Shape[] = ${JSON.stringify(shapes)};`, `export const G = ${vb};`, ``, `/** Kitset ${name}, ${style}, the ${s} px drawing${g ? ` (on the ${vb} grid)` : ""}. */`, `export const ${cn}${s}: KitIcon = (p) => draw(D, ${s}, ${s}, p, "${cn}${s}"${g});`];
    writeFileSync(join(OUT, `${cn}${s}.ts`), out.join("\n") + "\n");
    nmod++;
  }
  // Other boxes the code names (Kit<Name>12, Kit<Name>32): the nearest box's drawing.
  for (const u of used) {
    if (!u.startsWith(cn) || !/^\d{2}$/.test(u.slice(cn.length))) continue;
    const z = Number(u.slice(cn.length));
    if (SIZES.includes(z)) continue;
    const b = boxOf(z);
    writeFileSync(join(OUT, `${u}.ts`), [`// Generated by scripts/kitset/build.mjs from assets/kitset. Do not edit.`, `import { draw, type KitIcon } from "./core";`, `import { D, G } from "./${cn}${b}";`, ``, `/** Kitset ${name}, ${style}, the ${b} px drawing at ${z}. */`, `export const ${u}: KitIcon = (p) => draw(D, ${b}, ${z}, p, "${u}", G);`].join("\n") + "\n");
    nmod++;
  }
}
const have = new Set(comps.map(([cn]) => cn));
const missing = [...used].filter((u) => /^Kit[A-Z]/.test(u) && !["KitIcon", "KitProps"].includes(u) && !(/\d{2}$/.test(u) && have.has(u.replace(/\d{2}$/, ""))));
console.log(`kitset/: ${comps.length} icons, ${nmod} modules${missing.length ? `; NOT FOUND or unsized: ${missing.join(", ")}` : ""}`);

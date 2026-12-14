#!/usr/bin/env node
/**
 * Round 32: Kaleo's own system glyphs (design/system-glyphs, Figma 910:3603), as path data
 * for src/components/SysGlyph.tsx.
 *
 *   node scripts/system-glyphs.mjs
 *
 * Reads the currentColor SVGs (plain filled paths, each tagged data-layer ink, dim, warn or
 * crit) and writes src/components/sysGlyphData.ts with the sets the site draws:
 *
 *   tray20  the dock's tray tiles (Tray weight, 20 px in a 40 px tile)
 *   reg20   Control Center tiles, the Island, flyout rows (Regular weight)
 *   reg16   Control Center and flyout controls (Regular weight)
 *
 * Wi-Fi layers are split into one path per arc (outer arc first, the dot last), so CSS can
 * fill them from the dot out (globals.css, .tray-wifi). Nothing is run from the folder.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "design/system-glyphs/svg/currentColor");
const OUT = path.join(ROOT, "src/components/sysGlyphData.ts");

const BATTERY = ["0", "10-critical", "20-low", "30", "40", "50", "60", "70", "80", "90", "100"].map((l) => `battery-${l}`);
const CHARGING = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((l) => `battery-charging-${l}`);
const WIFI = ["0", "1", "2", "3", "4", "off"].map((s) => `wi-fi-${s}`);
const SPEAKER = ["0", "1", "2", "mute"].map((s) => `speaker-${s}`);

const SETS = {
  tray20: { dir: "20-tray", suffix: "-20-tray", names: [...BATTERY, ...CHARGING, "battery-saver", ...WIFI, ...SPEAKER, "headphones-default", "bell-default", "bell-off", "bell-badge-slot", "mic-on"] },
  reg20: { dir: "20", suffix: "-20", names: [...WIFI, ...SPEAKER, "headphones-default", "bluetooth-on", "bluetooth-off", "airplane-mode-default", "night-light-default", "battery-saver", "battery-80", "battery-charging-80", "bell-default", "bell-off"] },
  reg16: { dir: "16", suffix: "-16", names: [...SPEAKER, "headphones-default", "mic-on", "mic-off", "bell-default", "bell-off", "wi-fi-4", "wi-fi-off", "bluetooth-on", "bluetooth-off", "night-light-default"] },
};
const LAYER = { ink: "i", dim: "d", warn: "w", crit: "c" };

const out = {};
for (const [set, { dir, suffix, names }] of Object.entries(SETS)) {
  out[set] = {};
  for (const name of names) {
    const file = path.join(SRC, dir, `kd-glyph-${name}${suffix}.svg`);
    const svg = fs.readFileSync(file, "utf8");
    if (/transform|stroke=|<(?!svg|path|\/)/.test(svg)) throw new Error(`${file}: not plain filled paths`);
    const parts = [];
    for (const m of svg.matchAll(/<path ([^>]*?)\/>/g)) {
      const layer = m[1].match(/data-layer="(\w+)"/)?.[1];
      const d = m[1].match(/ d="([^"]+)"/)?.[1];
      if (!LAYER[layer] || !d) throw new Error(`${file}: unknown path`);
      const subs = name.startsWith("wi-fi-") && name !== "wi-fi-off" ? d.match(/M[^M]*/g) : [d];
      for (const s of subs) parts.push([LAYER[layer], s.trim()]);
    }
    out[set][name] = parts;
  }
}

const lines = [
  "// Written by scripts/system-glyphs.mjs from design/system-glyphs (Figma 910:3603). Do not edit.",
  "/** Layers: i ink, d dim (ink at 35%), w warn (battery 20), c crit (battery 10). */",
  'export type SysLayer = "i" | "d" | "w" | "c";',
  "export const SYS_GLYPHS = {",
];
for (const [set, glyphs] of Object.entries(out)) {
  lines.push(`  ${set}: {`);
  for (const [name, parts] of Object.entries(glyphs)) lines.push(`    ${JSON.stringify(name)}: ${JSON.stringify(parts)},`);
  lines.push("  },");
}
lines.push("} as const satisfies Record<string, Record<string, readonly (readonly [SysLayer, string])[]>>;", "");
fs.writeFileSync(OUT, lines.join("\n"));
console.log(`wrote ${path.relative(ROOT, OUT)}: ${Object.entries(out).map(([k, v]) => `${k} ${Object.keys(v).length}`).join(", ")}`);

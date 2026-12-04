"use client";

/**
 * Building blocks for the catalogue previews, on the widget type scale (./ui).
 * Previews draw in --ink, which the .wq-mini wrapper maps to the page's ink.
 *
 * Sizes (the catalogue's s, m, w are the owner's S, M, L):
 * - S, about 144 x 88 inside: one reading, 24px value, one label.
 * - M, about 316 x 80 inside: the reading at 32px and one row of context.
 * - L, about 316 x 226 inside: the reading at 48px, a chart or list, details.
 */

import { createContext, useContext, useState, type ReactNode } from "react";
import { Switch, SwitchMark } from "@/components/motion";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { T } from "@/components/widgets/ui";
import type { Brand } from "@/lib/widgetCatalog";

/** s = small (1 x 1), m = medium (2 x 1), w = wide (2 x 2). "l" is the owner's name for w. */
export type MiniSize = "s" | "m" | "w" | "l";
/** The three designed sizes. */
export type Z = "s" | "m" | "l";
export const zOf = (z: MiniSize): Z => (z === "w" || z === "l" ? "l" : z);

/**
 * Status colours follow the surface: deeper on light pages and light glass,
 * brighter on dark ones, so a coloured figure or arrow holds AA either way
 * (--wq-ok, --wq-warn and --wq-bad in globals.css). The hex is the fallback.
 */
export const OK = "var(--wq-ok, #2E9E6A)";
export const WARN = "var(--wq-warn, #C98A1E)";
export const BAD = "var(--wq-bad, #D8452F)";
export const MUTED = "rgb(var(--ink-rgb) / 0.4)";
export const TRACK = "rgb(var(--ink-rgb) / 0.12)";

/** A seeded wobble so each sparkline and bar set looks different but never changes. */
export function wave(seed: number, n: number) {
  // Rounded, so the server and the browser print the same styles (Math.sin can differ in the last digit).
  return Array.from({ length: n }, (_, i) => Math.round((0.5 + 0.32 * Math.sin(i * 0.9 + seed * 1.7) + 0.16 * Math.sin(i * 2.3 + seed)) * 1000) / 1000);
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** The focal value size per preview size. */
export const VAL: Record<Z, string> = { s: T.d24, m: T.d32, l: T.d48 };

/** A value and its label. */
/** `mono` is accepted for older callers; every big value uses the display face with tabular figures. */
export function Val({ v, s, z, tone, className = "" }: { v: ReactNode; s?: ReactNode; z: Z; mono?: boolean; tone?: string; className?: string }) {
  return (
    <span className={`flex min-w-0 flex-col ${className}`}>
      <span
        className={`${VAL[z]} ${T.num} ${T.ink} block max-w-full truncate`}
        style={tone ? { color: tone } : undefined}
      >
        {v}
      </span>
      {s && <span className={`${T.label} ${T.ink2} block max-w-full truncate ${z === "l" ? "mt-0.5" : ""}`}>{s}</span>}
    </span>
  );
}

/** A thin bar for a share. */
export function Bar({ p, h = 4, tone = "var(--accent)" }: { p: number; h?: number; tone?: string }) {
  return (
    <span className="relative block w-full shrink-0 overflow-hidden rounded-full" style={{ height: h, background: TRACK }}>
      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`, background: tone }} />
    </span>
  );
}

/** A progress ring with its value inside. */
export function Ring({ p, v, d, sub, tone = "var(--accent)" }: { p: number; v: ReactNode; d: number; sub?: string; tone?: string }) {
  const stroke = d >= 100 ? 8 : d >= 72 ? 6 : 5;
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  const size = d >= 120 ? T.d32 : d >= 72 ? T.d24 : T.d18;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <svg width={d} height={d} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={TRACK} strokeWidth={stroke} />
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={tone} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </svg>
      <span className="relative flex flex-col items-center">
        <span className={`${size} ${T.ink}`}>{v}</span>
        {sub && <span className={`${T.cap} ${T.ink2}`}>{sub}</span>}
      </span>
    </span>
  );
}

/**
 * Previews are drawings, except in the large view of the home page's panel and
 * the /widgets drawer, where their switches really switch (PreviewLive).
 */
export const PreviewLive = createContext(false);

/** A preview's switch: the shared motion switch, drawn, or working in a live preview. */
export function Toggle({ on, big, label = "Switch" }: { on: boolean; big?: boolean; label?: string }) {
  const live = useContext(PreviewLive);
  const [state, setState] = useState(on);
  if (!live) return <SwitchMark on={on} size={big ? "md" : "sm"} />;
  return <Switch checked={state} onChange={setState} label={label} size={big ? "md" : "sm"} stop />;
}

/** A sparkline that fills its box. */
export function Spark({ seed, n = 14, grid, h, className = "", tone = "var(--accent)", fill = true }: { seed: number; n?: number; grid?: boolean; h: number; className?: string; tone?: string; fill?: boolean }) {
  const pts = wave(seed, n);
  const d = pts.map((y, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 100).toFixed(2)},${(30 - y * 28).toFixed(2)}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={`block w-full shrink-0 overflow-visible ${className}`} style={{ height: h }} aria-hidden>
      {grid && [7.5, 15, 22.5].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="rgb(var(--ink-rgb) / 0.1)" vectorEffect="non-scaling-stroke" strokeDasharray="3 4" />)}
      {fill && <path d={`${d} L100,30 L0,30 Z`} fill={`color-mix(in srgb, ${tone} 16%, transparent)`} />}
      <path d={d} fill="none" stroke={tone} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Vertical bars from a seed; the last (or `hi`) one in full accent. */
export function Bars({ seed, n, h, hi, labels, tone = "var(--accent)", gap = 4 }: { seed: number; n: number; h: number; hi?: number; labels?: string[]; tone?: string; gap?: number }) {
  const v = wave(seed, n);
  const at = hi ?? n - 1;
  return (
    <span className="flex w-full flex-col gap-1">
      <span className="flex w-full items-end" style={{ height: h, gap }}>
        {v.map((y, i) => (
          <span key={i} className="min-w-0 flex-1 rounded-[3px]" style={{ height: `${Math.round(Math.max(0.12, y) * 100)}%`, background: tone, opacity: i === at ? 1 : 0.42 }} />
        ))}
      </span>
      {labels && (
        <span className="flex w-full" style={{ gap }}>
          {labels.map((l, i) => (
            <span key={i} className={`${T.cap} ${T.ink2} min-w-0 flex-1 text-center`}>
              {l}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

export function Dot({ c, ring, size = 8 }: { c: string; ring?: boolean; size?: number }) {
  return <span className="block shrink-0 rounded-full" style={{ width: size, height: size, background: c, boxShadow: ring ? `0 0 0 3px color-mix(in srgb, ${c} 25%, transparent)` : undefined }} />;
}

/** A status pill: dot and word, in the status colour on a tint. Text stays in ink for contrast. */
export function Badge({ c, v, big }: { c: string; v: string; big?: boolean }) {
  return (
    <span className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full ${big ? "h-7 px-3" : "h-6 px-2.5"} ${T.label} ${T.ink} font-semibold`} style={{ background: `color-mix(in srgb, ${c} 18%, transparent)` }}>
      <Dot c={c} size={7} />
      {v}
    </span>
  );
}

/** A small rounded choice, the picked one in the accent. */
export function Chip({ v, on }: { v: string; on?: boolean }) {
  return (
    <span className={`inline-flex h-7 shrink-0 items-center rounded-[8px] px-2.5 ${T.label} font-semibold ${on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `bg-[var(--chip)] ${T.ink}`}`}>{v}</span>
  );
}

/** A rounded tag at the end of a row. */
export function RowTag({ v }: { v: string }) {
  return <span className={`inline-flex h-5 shrink-0 items-center rounded-[6px] bg-[var(--chip)] px-1.5 ${T.cap} ${T.ink2} font-semibold`}>{v}</span>;
}

export type Row = { l: string; r?: string; c?: string; mono?: boolean; brand?: Brand; tag?: string; sub?: string; rTone?: string };

/**
 * A list of rows: a status dot or logo, the label, and a reading on the right.
 * Rows without a marker keep its space when others have one, so labels line
 * up. `fill` spreads the rows over the height the list is given (an L body
 * that is only the list), so the card has no empty foot.
 */
export function Rows({ rows, z, n, lines, fill }: { rows: Row[]; z: Z; n?: number; lines?: boolean; fill?: boolean }) {
  const count = n ?? (z === "l" ? 5 : 3);
  const big = z === "l";
  const shown = rows.slice(0, count);
  const logo = big ? "h-4 w-4" : "h-3.5 w-3.5";
  const dot = z === "s" ? 6 : 8;
  const gap = shown.some((r) => r.brand) ? logo : shown.some((r) => r.c) ? (dot === 6 ? "w-1.5" : "w-2") : "";
  return (
    <span className={`flex w-full min-w-0 flex-col ${fill ? "min-h-0 flex-1" : ""} ${lines ? "divide-y divide-[var(--ink-4)]" : fill ? "justify-between" : big ? "gap-2" : "gap-1"}`}>
      {shown.map((r, i) => (
        <span key={i} className={`flex min-w-0 items-center gap-2 ${lines ? (fill ? "flex-1 py-1" : "py-2 first:pt-0 last:pb-0") : ""} ${z === "s" ? T.label : T.row}`}>
          {r.brand ? <BrandLogo brand={r.brand} className={logo} /> : r.c ? <Dot c={r.c} size={dot} /> : gap ? <span className={`block shrink-0 ${gap}`} aria-hidden /> : null}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`${T.ink} truncate ${r.mono ? "font-mono text-[12px]" : ""} ${big && r.sub ? "font-semibold" : ""}`}>{r.l}</span>
            {big && r.sub && <span className={`${T.cap} ${T.ink2} truncate`}>{r.sub}</span>}
          </span>
          {r.tag && <RowTag v={r.tag} />}
          {r.r && (
            <span className={`${T.ink2} ${T.num} shrink-0 ${r.mono ? "font-mono text-[12px]" : ""}`} style={r.rTone ? { color: r.rTone } : undefined}>
              {r.r}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

/** Two to four small stats in a row, under a hairline. */
export function Stats({ items, top = true }: { items: [string, string][]; top?: boolean }) {
  return (
    <span className={`grid w-full gap-3 ${top ? "border-t border-[var(--ink-4)] pt-3" : ""}`} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(([k, v]) => (
        <span key={k} className="flex min-w-0 flex-col">
          <span className={`${T.cap} ${T.ink2} truncate`}>{k}</span>
          <span className={`${T.d18} ${T.ink} truncate`}>{v}</span>
        </span>
      ))}
    </span>
  );
}

/** A small caption heading inside a preview. */
export function Cap({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <span className={`${T.cap} ${T.ink2} flex w-full items-center justify-between gap-2`}>
      <span className="truncate">{children}</span>
      {right && <span className={`${T.num} shrink-0`}>{right}</span>}
    </span>
  );
}

/** A move up or down, green or red, as text in ink with a coloured arrow (AA on every page). */
export function Change({ v, big }: { v: string; big?: boolean }) {
  const down = v.startsWith("−");
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 ${big ? T.row : T.label} ${T.num} font-semibold ${T.ink}`}>
      <span className="text-[9px] leading-none" style={{ color: down ? BAD : OK }} aria-hidden>
        {down ? "▼" : "▲"}
      </span>
      {v.replace(/^[+−]/, "")}
    </span>
  );
}

/** A soft panel inset in a preview (code, a search field). */
export const SOFT = "bg-[var(--chip)]";

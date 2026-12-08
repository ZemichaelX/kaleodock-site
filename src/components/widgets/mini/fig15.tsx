"use client";

/**
 * Widget faces from the Figma round 15 desks (Widgets 1440 and 390): the
 * cards that moved, changed size or joined another desk (Money, Trading,
 * Travel, Health, Social, News), and the lists that now show two rows and a
 * "+N more" line. They follow the same three zones as fig.tsx: a header
 * (drawn by the card), the body, a footer pinned to the bottom.
 *
 * Sample numbers only. The sample moment is Sat 5 Dec 2026, 21:27, New York;
 * durations read "5d 11h", "4h 10m". Numbers are tabular.
 */

import {
  type FluentIcon,
} from "@fluentui/react-icons";
import type { Brand } from "@/lib/widgetCatalog";
import { ACCENT, Big, Cap, Col, FIG, INK, INK2, Pill, TRACK, WARNC, type Fig } from "./fig";
import type { Z } from "./parts";

/* ---------- Pieces ---------- */

/** A ring with a value in it. */
function Arc({ p, d, v, sub, w = 8, tone = ACCENT }: { p: number; d: number; v: string; sub?: string; w?: number; tone?: string }) {
  const r = (d - w) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <svg width={d} height={d} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={TRACK} strokeWidth={w} />
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={tone} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </svg>
      <span className="relative flex flex-col items-center">
        <span className={`${d >= 96 ? "fd-m" : "fd-s"} ${INK}`}>{v}</span>
        {sub && <span className={`t-caption ${INK2}`}>{sub}</span>}
      </span>
    </span>
  );
}

/** A value with a unit, the unit riding the baseline 4px after it. */
function Num({ v, unit, size = "xl", tone }: { v: string; unit?: string; size?: "xl" | "l" | "m" | "s"; tone?: string }) {
  return <Big v={v} unit={unit} size={size} tone={tone} />;
}

/* ---------- Faces ---------- */

const R15: Record<string, Fig> = {
  /* Money */
  /* Trading */
  /* Travel */
  /* Health */
  /* Social */
  /* News */
  /* Utilities, Calendar, Productivity */
  "Headphone battery": {
    head: "Aura Buds Pro",
    chip: (z) => (z === "s" ? null : <Pill v="Connected" tone="up" />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="66%" /><span className={`t-label ${INK2} mt-2 block`}>About 4h left</span></span>} foot={<Cap>Case 40%</Cap>} />;
      const rings: [string, number][] = [
        ["Left", 0.68],
        ["Right", 0.64],
        ["Case", 0.4],
      ];
      return (
        <span className="flex h-full w-full items-center justify-around">
          {rings.map(([k, p]) => (
            <span key={k} className="flex flex-col items-center gap-1.5">
              <Arc p={p} d={z === "m" ? 60 : 84} v={`${Math.round(p * 100)}%`} w={6} tone={k === "Case" ? WARNC : ACCENT} />
              <span className={`t-label ${INK2}`}>{k}</span>
            </span>
          ))}
        </span>
      );
    },
  },
};

/** Round 15 faces take over from the older ones where both exist. */
const ALL: Record<string, Fig> = { ...FIG, ...R15 };

/** The Figma face for a widget at a size, if one is drawn. */
export function figFor(name: string, z: Z): Fig | undefined {
  const f = ALL[name];
  return f && (!f.only || f.only.includes(z)) ? f : undefined;
}

/** A widget's Figma face at any size (for its icon). */
export const figAny = (name: string): Fig | undefined => ALL[name];

/** The header icon for a widget at a size, where a face sets one. */
export function figIcon(name: string, z?: Z): Brand | FluentIcon | undefined {
  const f = z ? figFor(name, z) : ALL[name];
  return (z && f?.iconAt?.(z)) || f?.icon;
}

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
  Copy16Regular,
  Next16Regular,
  Pause16Regular,
} from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import type { Brand } from "@/lib/widgetCatalog";
import { ACCENT, Big, Cap, Col, FIG, INK, INK2, Meter, More, Pill, TRACK, UP, WARNC, type Fig } from "./fig";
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

/** A row: a title (and a small note beside it), a value on the right. */
function Line({ t, note, r, rTone, logo }: { t: string; note?: string; r: ReactNode; rTone?: string; logo?: Brand }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {logo && <BrandLogo brand={logo} className="h-4 w-4 shrink-0" />}
      <span className={`t-title ${INK} shrink-0`}>{t}</span>
      {note && <span className={`t-label ${INK2} min-w-0 truncate`}>{note}</span>}
      <span className={`t-title ml-auto shrink-0 ${INK}`} style={rTone ? { color: rTone } : undefined}>
        {r}
      </span>
    </span>
  );
}

/** Initials in a circle (people in sample data). */
function Who({ i }: { i: string }) {
  return <span className={`fg-avatar t-caption ${INK2} !h-8 !w-8 shrink-0`}>{i}</span>;
}

/** A soft button (Add a glass, Start, Copy). */
function Btn({ icon, children, accent, wide }: { icon?: ReactNode; children: ReactNode; accent?: boolean; wide?: boolean }) {
  return (
    <span className={`fg15-btn t-title ${accent ? "is-accent" : ""} ${wide ? "is-wide" : ""}`}>
      {icon}
      {children}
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
  Birthdays: {
    body: (z) => {
      const rows: [string, string, string, string][] = [
        ["SC", "Sarah Chen", "Tuesday 8 Dec", "in 3 days"],
        ["DP", "Daniel Park", "Saturday 19 Dec", "in 14 days"],
        ["AM", "Alex Morgan", "Saturday 2 Jan", "in 28 days"],
        ["LF", "Lena Fischer", "Thursday 14 Jan", "in 40 days"],
      ];
      if (z === "s")
        return (
          <Col
            top={<Who i="SC" />}
            foot={
              <span className="flex flex-col">
                <span className={`t-title ${INK}`}>Sarah Chen</span>
                <Cap>Tuesday, in 3 days</Cap>
              </span>
            }
          />
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 2 : 4).map(([i, n, d, when]) => (
            <span key={n} className="flex items-center gap-2.5">
              <Who i={i} />
              <span className="flex min-w-0 flex-col">
                <span className={`t-title ${INK} truncate`}>{n}</span>
                <Cap>{d}</Cap>
              </span>
              <span className={`t-label ${INK2} ml-auto shrink-0`}>{when}</span>
            </span>
          ))}
          <More>{z === "m" ? "Then Alex Morgan, Sat 2 Jan" : "Then Mateo Silva, Sun 31 Jan"}</More>
        </span>
      );
    },
  },
  Snippets: {
    body: (z) => {
      const rows: [string, string][] = [
        ["Out of office reply", ";ooo"],
        ["Weekly update", ";wk"],
        ["Code review checklist", ";cr"],
        ["Invoice note", ";inv"],
        ["My address", ";addr"],
      ];
      const copy = (
        <span className="fg-roundbtn" aria-hidden>
          <Copy16Regular />
        </span>
      );
      if (z === "s")
        return (
          <Col
            top={
              <span className="flex flex-col gap-1 pt-1">
                <span className={`t-title ${INK}`}>Out of office reply</span>
                <Cap>Type ;ooo to paste</Cap>
              </span>
            }
            foot={<Btn icon={<Copy16Regular aria-hidden />}>Copy</Btn>}
          />
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 3 : 5).map(([t, k]) => (
            <span key={t} className="flex items-center gap-2">
              <span className={`t-label ${INK} font-semibold truncate`}>{t}</span>
              {z === "l" && <span className={`t-caption ${INK2}`}>{k}</span>}
              <span className="ml-auto">{copy}</span>
            </span>
          ))}
        </span>
      );
    },
  },
  "Stream schedule": {
    head: "Schedule",
    chip: (z) => (z === "s" ? null : <span className={`t-label ${INK2}`}>Next 7 days</span>),
    body: (z) => {
      const rows: [string, string, string][] = [
        ["Sun 6 Dec", "Sunday chill stream", "18:00"],
        ["Tue 8 Dec", "Building a synth, live", "20:00"],
        ["Thu 10 Dec", "Skyward Drift, part 2", "19:30"],
        ["Sat 12 Dec", "Viewer games night", "20:00"],
      ];
      if (z === "s")
        return (
          <Col
            top={
              <span className="flex flex-col gap-1 pt-1">
                <span className={`t-label ${INK2}`}>Sun 6 Dec, 18:00</span>
                <span className={`t-title ${INK} line-clamp-2`}>Sunday chill stream</span>
              </span>
            }
            foot={<More>3 more this week</More>}
          />
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 2 : 4).map(([d, t, h]) => (
            <span key={d} className="grid grid-cols-[84px_1fr] items-start">
              <span className="t-label" style={{ color: UP }}>
                {d}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className={`t-title ${INK} truncate`}>{t}</span>
                <Cap>{h}</Cap>
              </span>
            </span>
          ))}
          <More>{z === "m" ? "Then Thu 10 Dec, Skyward Drift, part 2" : "Then Tue 15 Dec, Q and A"}</More>
        </span>
      );
    },
  },
  "Download queue": {
    head: "Downloads",
    chip: (z) => (z === "s" ? null : <span className={`t-label ${INK2}`}>48 MB/s</span>),
    body: (z) => {
      const item = (
        <span className="flex min-w-0 items-center gap-3">
          <span className="fg15-thumb h-12 w-12 shrink-0 rounded-[10px]" aria-hidden />
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-2">
              <span className={`t-title ${INK} truncate`}>Northbound, update 1.4</span>
              <span className={`t-label ${INK2}`}>62%</span>
            </span>
            <Meter p={0.62} />
            <Cap>2.1 of 3.4 GB, about 30s</Cap>
          </span>
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-3"><Num v="62%" size="l" /></span>} foot={<span className="flex flex-col gap-2"><Meter p={0.62} /><Cap>Northbound, 30s left</Cap></span>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between gap-3">
          {item}
          {z === "l" && (
            <span className="flex flex-col gap-2">
              <Line t="Hollow Tide" note="Queued" r="8.2 GB" />
              <Line t="Ember Run" note="Queued" r="1.1 GB" />
            </span>
          )}
          <More>{z === "m" ? "2 more in the queue" : "Then the queue is clear"}</More>
        </span>
      );
    },
  },
  "Focus timer": {
    only: ["m"],
    head: "Focus",
    body: () => (
      <span className="flex h-full w-full items-center gap-5">
        <Arc p={0.26} d={104} v="18:24" sub="of 25 min" w={8} />
        <span className="flex min-w-0 flex-col gap-2">
          <span className="flex flex-col">
            <span className={`fd-s ${INK}`}>Round 2 of 4</span>
            <span className={`t-label ${INK2}`}>Break at 21:45</span>
          </span>
          <span className="flex items-center gap-1" aria-hidden>
            <span className="block h-1.5 w-1.5 rounded-full" style={{ background: ACCENT }} />
            <span className="block h-1.5 w-4 rounded-full" style={{ background: ACCENT }} />
            <span className="block h-1.5 w-1.5 rounded-full" style={{ background: TRACK }} />
            <span className="block h-1.5 w-1.5 rounded-full" style={{ background: TRACK }} />
          </span>
          <span className="flex items-center gap-2">
            <Btn icon={<Pause16Regular aria-hidden />}>Pause</Btn>
            <span className="fg-roundbtn" aria-hidden>
              <Next16Regular />
            </span>
          </span>
        </span>
      </span>
    ),
  },
  "Time until": {
    body: (z) => {
      const top = <span className="pt-3"><Num v="5d 11h" size="l" /></span>;
      const bar = <Meter p={0.72} />;
      if (z === "s") return <Col top={top} foot={<span className="flex flex-col gap-2">{bar}<Cap>Release day, Fri 09:00</Cap></span>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end justify-between gap-3">
            {top}
            <span className={`t-label ${INK2} pb-1`}>Release day, Fri 09:00</span>
          </span>
          {bar}
          {z === "l" && (
            <span className="flex flex-col gap-2">
              <Line t="Started" r="Mon 30 Nov" />
              <Line t="Days left" r="5" />
            </span>
          )}
          <More>Counting from Mon 30 Nov, 72% of the way</More>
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

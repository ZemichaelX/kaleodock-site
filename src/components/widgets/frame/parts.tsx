"use client";

/**
 * Pieces for faces on the WidgetFrame (./WidgetFrame.tsx), drawn from the Figma
 * components: Chip 59:118, Toggle, Segmented tabs, Icon button, Button, the
 * well, meters, bars, area charts and rings. Colours come from the frame's tone
 * tokens (--wf-* in globals.css, "Round 16: widget frame"), which follow the
 * card's ink, so every piece works on Light and Dark glass. All <span>s and SVG:
 * the card on /widgets is a <button>.
 */

import { KitArrowDown12 } from "@/components/icons/kitset/KitArrowDown12";
import { KitArrowUp12 } from "@/components/icons/kitset/KitArrowUp12";
import { KitCheckbox16 } from "@/components/icons/kitset/KitCheckbox16";
import { KitCheckboxBlank16 } from "@/components/icons/kitset/KitCheckboxBlank16";
import type { CSSProperties, ReactNode } from "react";
import { useDetail, useLiveText } from "../detail/context";
import { bar, LiveCheck, LivePrimary, LiveProgress, LiveRing, LiveSegmented, LiveSlider, LiveToggle } from "../detail/live";
import { RING_PX, Row, Small, Stack, Text, useFrame, type Gap, type Tone } from "./WidgetFrame";

/*
 * Round 16, detail view: inside <DetailProvider> (../detail/context.tsx) Toggle,
 * Check, Segmented, Slider, Progress, the accent IconButton, a countdown's Ring and
 * Liquid work (sample data, local state). Everywhere else they draw exactly as
 * before. The additions are backwards-compatible: new optional props only, and
 * three new parts (Slider, Progress, Liquid). The context file lists them all.
 */
export { useBound, useDetail } from "../detail/context";
export { Liquid } from "../detail/live";

/* ---------- Chips and controls ---------- */

export type ChipTone = "neutral" | "accent" | "up" | "down" | "success" | "warning" | "error";

/**
 * The widget chip (Figma Chip 59:118): 22 tall, a hairline rim, a 6 px status dot
 * or a 12 px icon, and a Text/Label. Up and Down carry an arrow; the rest a dot
 * unless `icon` is given. `dot={false}` drops the dot (a count, a shortcut).
 */
export function Chip({ tone = "neutral", icon, dot = true, children }: { tone?: ChipTone; icon?: ReactNode; dot?: boolean; children?: ReactNode }) {
  const text = useLiveText(children);
  const lead = icon ?? (tone === "up" ? <KitArrowUp12 /> : tone === "down" ? <KitArrowDown12 /> : dot ? <span className="wf-chip-dot" /> : null);
  return (
    <span className="wf-chip wf-label" data-tone={tone}>
      {lead && (
        <span className="wf-chip-lead" aria-hidden>
          {lead}
        </span>
      )}
      {text}
    </span>
  );
}

/** A switch, 36 x 22 (Figma Toggle). On: the accent; off: the track. `label` names it in the detail view, where it flips. */
export function Toggle({ on = true, label }: { on?: boolean; label?: string }) {
  if (useDetail().on) return <LiveToggle on={on} label={label} />;
  return (
    <span className="wf-toggle" data-on={on ? "" : undefined} aria-hidden>
      <span className="wf-toggle-knob" />
    </span>
  );
}

/** Segmented tabs, 28 tall (Figma Segmented tabs). `full` stretches it to the row's width. */
export function Segmented({ items, on = 0, full }: { items: string[]; on?: number; full?: boolean }) {
  if (useDetail().on) return <LiveSegmented items={items} on={on} full={full} />;
  return (
    <span className={`wf-seg ${full ? "is-full" : ""}`} aria-hidden>
      {items.map((t, i) => (
        <span key={t} className="wf-seg-item wf-label" data-on={i === on ? "" : undefined}>
          {t}
        </span>
      ))}
    </span>
  );
}

/**
 * A round icon button, 32 or 40 (Figma Icon button). Accent is the one primary action:
 * in the detail view it plays and pauses the widget's run (its glyph follows).
 */
export function IconButton({ size = 32, accent, children }: { size?: 32 | 40; accent?: boolean; children?: ReactNode }) {
  const d = useDetail();
  if (d.on && accent) return <LivePrimary size={size}>{children}</LivePrimary>;
  return (
    <span className="wf-ibtn" data-size={size} data-accent={accent ? "" : undefined} aria-hidden>
      {children}
    </span>
  );
}

/**
 * A secondary button, 32 tall: an optional 16 px glyph and a Text/Title label.
 * `accent` (round 16) fills it with the accent for the one primary action
 * (Join, Pause, Record), as IconButton's accent does.
 */
export function Button({ icon, full, accent, children }: { icon?: ReactNode; full?: boolean; accent?: boolean; children?: ReactNode }) {
  return (
    <span className={`wf-btn wf-title ${full ? "is-full" : ""}`} style={accent ? { background: "var(--wf-mark)", color: "var(--wf-on-mark)" } : undefined} aria-hidden>
      {icon}
      {children}
    </span>
  );
}

/** A shortcut, as a small key cap (Commands: Ctrl + Alt + K). */
export function KeyCap({ children }: { children?: ReactNode }) {
  return <span className="wf-key wf-caption">{children}</span>;
}

/** A checkbox glyph, 16 px: checked in the accent, unchecked in secondary ink. In the detail view it ticks. */
export function Check({ on }: { on?: boolean }) {
  const glyph = (v?: boolean) => (v ? <KitCheckbox16 className="wf-check is-on" aria-hidden /> : <KitCheckboxBlank16 className="wf-check" aria-hidden />);
  if (useDetail().on) return <LiveCheck on={!!on} glyph={glyph} />;
  return glyph(on);
}

/* ---------- Surfaces ---------- */

/**
 * A well: fill/well, radius 12 (8 for keys and tiles). Content stacks with `gap`
 * (or sits in a row with `row`). Padding comes from the gap scale.
 */
export function Well({
  pad = 12,
  padY,
  gap = 4,
  row,
  radius = 12,
  strong,
  center,
  grow,
  className = "",
  style,
  children,
}: {
  pad?: Gap;
  padY?: Gap;
  gap?: Gap;
  row?: boolean;
  radius?: 8 | 12;
  strong?: boolean;
  center?: boolean;
  grow?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <span
      className={`wf-well ${row ? "is-row" : ""} ${strong ? "is-strong" : ""} ${center ? "is-center" : ""} ${grow ? "wf-grow" : ""} ${className}`}
      style={{ padding: `${padY ?? pad}px ${pad}px`, gap, borderRadius: radius, ...style }}
    >
      {children}
    </span>
  );
}

/* ---------- Readings ---------- */

const TONE: Record<string, string> = {
  accent: "var(--wf-mark)",
  up: "var(--wf-up)",
  down: "var(--wf-down)",
  warn: "var(--wf-warn)",
  primary: "var(--wf-ink)",
  secondary: "var(--wf-ink-2)",
  tertiary: "var(--wf-ink-3)",
  track: "var(--wf-track)",
  strong: "var(--wf-well-strong)",
};
/** A tone as a CSS colour. */
export const toneColor = (t: Tone | "track" | "strong") => TONE[t];

/** A thin bar for a share: 6 tall by default, the accent on the track. */
export function Meter({ p, h = 6, tone = "accent" }: { p: number; h?: 4 | 5 | 6 | 8 | 12; tone?: Tone }) {
  return (
    <span className="wf-meter" style={{ height: h }} aria-hidden>
      <span style={{ width: `${Math.round(Math.max(0, Math.min(1, p)) * 1000) / 10}%`, background: TONE[tone] }} />
    </span>
  );
}

/**
 * A slider (Figma Volume): a 4 px track, the share in the tone, a 16 px off-white
 * knob. In the detail view it drags (pointer, arrows 2%, Page keys 10%). `bind`
 * shares its value with the face: read it with useBound(bind, p) for the number.
 */
export function Slider({ p, bind, label = "Level", tone = "accent" }: { p: number; bind?: string; label?: string; tone?: Tone }) {
  const d = useDetail();
  if (d.on) return <LiveSlider p={p} bind={bind} label={label} tone={TONE[tone]} />;
  return (
    <span className="wf-slider" style={bar(p, { "--wf-slider-fill": TONE[tone] })} aria-hidden>
      <span className="wf-slider-track">
        <span className="wf-slider-fill" />
      </span>
      <span className="wf-slider-knob" />
    </span>
  );
}

/**
 * A track's progress, 4 tall by default, the accent on the track. In the detail view
 * it follows the widget's run (a playing track moves it) and drags to scrub.
 */
export function Progress({ p, h = 4, label = "Progress" }: { p: number; h?: 4 | 6; label?: string }) {
  const d = useDetail();
  if (d.on && d.run?.kind === "track") return <LiveProgress p={p} h={h} label={label} />;
  return (
    <span className="wf-progress" style={bar(p, { height: h })} aria-hidden>
      <span className="wf-progress-fill" />
    </span>
  );
}

/** A meter split into parts (Disk space L): each part's share and tone, the rest is track. */
export function SplitMeter({ parts, h = 12 }: { parts: [number, string][]; h?: 6 | 12 }) {
  return (
    <span className="wf-meter is-split" style={{ height: h }} aria-hidden>
      {parts.map(([p, c], i) => (
        <span key={i} style={{ width: `${p * 100}%`, background: c, position: "static" }} />
      ))}
    </span>
  );
}

/** A 6 or 8 px status dot. */
export function Dot({ tone = "accent", d = 6, color }: { tone?: Tone | "track"; d?: 6 | 8; color?: string }) {
  return <span className="wf-dot" style={{ width: d, height: d, background: color ?? TONE[tone] }} aria-hidden />;
}

/** Initials in a circle (people in sample data). */
export function Avatar({ i, d = 28 }: { i: string; d?: 20 | 28 }) {
  return (
    <span className="wf-avatar wf-caption" style={{ width: d, height: d }} aria-hidden>
      {i}
    </span>
  );
}

/** A colour sample: a circle or a rounded square with a hairline. */
export function Swatch({ c, d = 20, square }: { c: string; d?: number; square?: boolean }) {
  return <span className="wf-swatch" style={{ width: d, height: d, background: c, borderRadius: square ? 12 : 999 }} aria-hidden />;
}

/* ---------- Charts ---------- */

/**
 * Vertical bars from values 0 to 1, on equal columns (`gap` apart). The bar at
 * `hi` (default the last) takes the accent, the rest fill/well-strong. With
 * `labels`, a caption row sits 4 under them.
 */
export function Bars({
  v,
  h,
  hi,
  gap = 4,
  radius = 4,
  labels,
  hiLabel = true,
  tones,
  grow,
}: {
  v: number[];
  h?: number;
  hi?: number | null;
  gap?: Gap;
  radius?: number;
  labels?: string[];
  hiLabel?: boolean;
  tones?: (i: number) => string | undefined;
  grow?: boolean;
}) {
  const at = hi === undefined ? v.length - 1 : hi;
  const bars = (
    <span className={`wf-bars ${grow ? "wf-grow" : ""}`} style={{ height: grow ? undefined : h, gap }} aria-hidden>
      {v.map((y, i) => (
        <span key={i} style={{ height: `${Math.round(Math.max(0.04, Math.min(1, y)) * 1000) / 10}%`, borderRadius: radius, background: tones?.(i) ?? (i === at ? "var(--wf-mark)" : "var(--wf-well-strong)") }} />
      ))}
    </span>
  );
  if (!labels) return bars;
  return (
    <span className={`wf-stack ${grow ? "wf-grow" : ""}`} style={{ gap: 4 }}>
      {bars}
      <span className="wf-row" style={{ gap }} aria-hidden>
        {labels.map((l, i) => (
          <span key={i} className="wf-caption wf-text wf-nowrap" data-tone={hiLabel && i === at ? "primary" : "secondary"} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center" }}>
            {l}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Points (0 to 1, bottom to top) as an SVG path in a 100 x 30 box. */
function path(pts: number[]) {
  return pts.map((y, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 100).toFixed(2)},${(30 - y * 28 - 1).toFixed(2)}`).join(" ");
}

/**
 * An area chart: an accent line over a soft fill. `h` fixes its height; without
 * it the chart grows to fill its stack. `second` draws a thinner line in ink
 * (Network speed's upload). `tone` (round 16, faces C) draws a price in its
 * move, "up" or "down", instead of the accent; default "accent".
 */
export function Area({ pts, h, second, fill = true, tone = "accent" }: { pts: number[]; h?: number; second?: number[]; fill?: boolean; tone?: "accent" | "up" | "down" }) {
  const d = path(pts);
  const line = TONE[tone];
  return (
    <span className={`wf-chart ${h ? "" : "wf-grow"}`} style={h ? { height: h } : undefined} aria-hidden>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" width="100%" height="100%">
        {fill && <path d={`${d} L100,30 L0,30 Z`} fill={tone === "accent" ? "var(--wf-soft)" : `color-mix(in srgb, ${line} 16%, transparent)`} />}
        <path d={d} fill="none" stroke={line} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {second && <path d={path(second)} fill="none" stroke="var(--wf-ink-2)" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
      </svg>
    </span>
  );
}

/** A small trend line (Resend's rows): 40 x 16, the accent, or a price's move with `tone` (round 16). */
export function Spark({ pts, w = 40, h = 16, tone = "accent" }: { pts: number[]; w?: number; h?: number; tone?: "accent" | "up" | "down" }) {
  return (
    <svg width={w} height={h} viewBox="0 0 100 30" preserveAspectRatio="none" className="wf-spark" aria-hidden>
      <path d={path(pts)} fill="none" stroke={TONE[tone]} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * A ring: the share `p` in the accent over the track, round caps, the value
 * centred in it (a RingValue or a small label).
 */
export function Ring({
  p,
  d: asked,
  stroke,
  tone = "accent",
  several,
  children,
}: {
  p: number;
  d: number;
  stroke: number;
  tone?: Tone;
  /** One of several small rings in one tile (the written exception: Headphone battery, Device batteries): keeps `d`. */
  several?: boolean;
  children?: ReactNode;
}) {
  const live = useDetail();
  // Round 25 (widget sizing): a widget's ring is 88 at S and M and 120 at L, painted size,
  // as Figma draws it (an 88 or 120 frame). Faces asked for 96, 128 or 144, which drew the
  // ring and its value bigger than the component; any ring of 80 or more is the widget's
  // ring and takes the frame's size. Smaller rings (a row of device batteries) keep theirs.
  const { size } = useFrame();
  const d = asked >= 80 && !several ? RING_PX[size] : asked;
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ring = (q: number) => (
    <svg width={d} height={d} aria-hidden>
      <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke="var(--wf-track)" strokeWidth={stroke} />
      <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={TONE[tone]} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(c * q).toFixed(2)} ${c.toFixed(2)}`} transform={`rotate(-90 ${d / 2} ${d / 2})`} />
    </svg>
  );
  // A countdown's ring is its pause button in the detail view, and shows the time left.
  if (live.on && live.run?.kind === "down")
    return (
      <LiveRing d={d} ring={ring}>
        {children}
      </LiveRing>
    );
  return (
    <span className="wf-ring" style={{ width: d, height: d }}>
      {ring(p)}
      {children && <span className="wf-ring-in">{children}</span>}
    </span>
  );
}

/**
 * A coming-soon S card's ring: its footer row is the Coming soon chip (WidgetFrame), so the
 * body has no room for the 88 ring. A 56 ring with its value and caption beside it.
 */
export function RingRow({ p, value, caption, stroke = 6 }: { p: number; value: ReactNode; caption?: ReactNode; stroke?: number }) {
  return (
    <Row gap={12} align="center">
      <Ring p={p} d={56} stroke={stroke} />
      <Stack gap={0}>
        <Small>{value}</Small>
        {caption && <Text kind="caption">{caption}</Text>}
      </Stack>
    </Row>
  );
}

/* ---------- Pictures ---------- */

/** A picture with a hairline: `src` as a cover image. `grow` fills the stack it sits in. */
export function Thumb({ src, w, h, radius = 8, grow, square }: { src: string; w?: number; h?: number; radius?: 8 | 12; grow?: boolean; square?: boolean }) {
  const box = square ? { height: "100%", aspectRatio: "1", width: "auto" } : { width: w ?? "100%", height: h };
  return <span className={`wf-thumb ${grow ? "wf-grow" : ""}`} style={{ ...box, borderRadius: radius, backgroundImage: `url(${src})` }} aria-hidden />;
}

/** A sample QR code on an off-white tile: three finder squares and a seeded pattern. Never a real code. */
export function Qr({ d }: { d: number }) {
  const n = 21;
  const on = (x: number, y: number) => {
    const finder = (cx: number, cy: number) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7 && (x === cx || x === cx + 6 || y === cy || y === cy + 6 || (x >= cx + 2 && x <= cx + 4 && y >= cy + 2 && y <= cy + 4));
    if (finder(0, 0) || finder(14, 0) || finder(0, 14)) return true;
    if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) return false;
    return ((x * 7 + y * 13 + x * y) % 5 < 2) !== ((x + y * 3) % 7 === 0);
  };
  const cells: ReactNode[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y)) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" />);
  const inner = Math.round(d * 0.86);
  return (
    <span className="wf-qr" style={{ width: d, height: d }} aria-hidden>
      <svg viewBox={`0 0 ${n} ${n}`} width={inner} height={inner} shapeRendering="crispEdges">
        <g fill="#101216">{cells}</g>
      </svg>
    </span>
  );
}

/** A square key or tile on a well (calculator keys, emoji, command tiles): centred content, `grow` shares the row. */
export function Tile({ h, w, radius = 8, accent, strong, grow = true, children }: { h: number; w?: number; radius?: 8 | 12; accent?: boolean; strong?: boolean; grow?: boolean; children?: ReactNode }) {
  return (
    <span className={`wf-tile ${grow ? "wf-grow" : ""} ${accent ? "is-accent" : ""} ${strong ? "is-strong" : ""}`} style={{ height: h, width: w, borderRadius: radius }} aria-hidden>
      {children}
    </span>
  );
}

/** The frame's size, for faces that size a chart or ring by it. */
export function useSize() {
  return useFrame().size;
}

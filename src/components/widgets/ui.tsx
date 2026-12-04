"use client";

/**
 * Widget primitives: one spacing system, one type scale, one set of controls,
 * shared by the six live widgets, the dock widgets, Control Center and every
 * catalogue preview.
 *
 * Spacing: 12px inner padding on S, 16px on M and L, 8px gaps.
 * Radii: the frame is 16. A shape that sits concentric to it (album art, a
 * full-width panel) is inset 8 with radius 8 (16 minus 8). Small parts inside
 * (buttons, chips, bars) use 8 or less, and pills inside a track take the
 * track's radius minus its inset.
 * Type: big values in Funnel Display at 48, 32, 24 or 18px; text in Funnel
 * Sans at 14, 13, 12 or 11px; every number in tabular figures.
 * Controls: icon buttons on a 32px hit area with 16px Fluent glyphs, and a
 * segmented control with equal segments and a sliding pill, 28 or 32px tall.
 */

import { useMemo, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useSceneOptional } from "@/lib/state";

/* ---------- Accent fills that hold AA ---------- */

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]: number[]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a: number[], b: number[]) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/**
 * The scene accent, nudged until its own ink reads at 4.5:1 on it. Widgets
 * put 11 to 13px text on accent fills (the current event, a Join button),
 * and one Scene's pair (Chill's orange and cream) sits at 3.6:1. The nudge
 * mixes toward black under light ink, toward white under dark ink, in 2%
 * steps, so the colour stays the Scene's. Returns the accent unchanged when
 * it already passes.
 */
export function aaAccent(accent: string, ink: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(accent) || !/^#[0-9a-f]{6}$/i.test(ink)) return accent;
  const a = hex(accent);
  const i = hex(ink);
  const to = lum(i) > 0.4 ? [0, 0, 0] : [255, 255, 255];
  for (let n = 0; n <= 20; n++) {
    const k = n * 0.02;
    const c = a.map((v, j) => Math.round(v * (1 - k) + to[j] * k));
    if (ratio(c, i) >= 4.5) return n ? `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}` : accent;
  }
  return accent;
}

/** A style that swaps in the AA accent on a widget's root; undefined when the Scene's accent already passes. */
export function useAAAccent(): CSSProperties | undefined {
  const ctx = useSceneOptional();
  const accent = ctx?.scene.accent;
  const ink = ctx?.scene.accentInk;
  return useMemo(() => {
    if (!accent || !ink) return undefined;
    const a = aaAccent(accent, ink);
    return a === accent ? undefined : ({ "--accent": a } as CSSProperties);
  }, [accent, ink]);
}

export type WidgetSize = "S" | "M" | "L";

/** Inner padding per size. */
export const PAD: Record<WidgetSize, number> = { S: 12, M: 16, L: 16 };
/** The frame radius, and the radius of a shape inset 8 inside it. */
export const RADIUS = { frame: 16, inset: 8, part: 8 } as const;

/* ---------- Type scale ---------- */

const DISPLAY = "font-display font-medium tabular-nums";

/**
 * Fixed sizes. `ink` and `ink2` are the two text colours that pass AA on
 * every Scene; `--ink-3` is for strokes and fills only, never for text.
 */
export const T = {
  /** The focal number on L, and the clock on M. */
  d48: `${DISPLAY} text-[48px] leading-[52px] tracking-[-0.03em]`,
  /** The focal number on M, a big secondary number on L. */
  d32: `${DISPLAY} text-[32px] leading-[36px] tracking-[-0.025em]`,
  /** The focal number on S. */
  d24: `${DISPLAY} text-[24px] leading-[28px] tracking-[-0.02em]`,
  /** Numbers in rows and stat grids. */
  d18: `${DISPLAY} text-[18px] leading-[22px] tracking-[-0.01em]`,
  /** A title: track, event, setting. */
  title: "text-[14px] leading-[18px] font-semibold",
  /** A title on S, a row's main text on M and L. */
  row: "text-[13px] leading-[18px]",
  /** Labels and secondary text. */
  label: "text-[12px] leading-[16px] font-medium",
  /** The smallest text: axis ticks, units, tags. */
  cap: "text-[11px] leading-[14px] font-medium",
  num: "tabular-nums",
  ink: "text-[var(--ink)]",
  ink2: "text-[var(--ink-2)]",
} as const;

/* ---------- Frame ---------- */

/**
 * The widget's card: 16px radius, 12px padding on S and 16px on M and L, an
 * optional header row (16px icon, 8px, the label on the left; a tag or control
 * on the right; 20px tall), and an 8px gap before the body. S never has a
 * header: it shows one thing.
 */
export function WidgetFrame({
  size,
  icon,
  label,
  meta,
  children,
  className = "",
  bodyClassName = "",
  flush = false,
}: {
  size: WidgetSize;
  /** The header icon: a 16px Fluent Regular glyph or the service's logo, left of the label (as on every catalogue card). */
  icon?: ReactNode;
  label?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** No padding: the body places its own (for full-bleed art). */
  flush?: boolean;
}) {
  const pad = flush ? "" : size === "S" ? "p-3" : "p-4";
  const head = size !== "S" && (label || meta);
  const accent = useAAAccent();
  return (
    <div className={`kwidget flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[16px] ${pad} ${className}`} style={accent}>
      {head && (
        <div className="flex h-5 shrink-0 items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            {icon && (
              <span className={`grid h-4 w-4 shrink-0 place-items-center ${T.ink2} [&>*]:h-4 [&>*]:w-4`} aria-hidden>
                {icon}
              </span>
            )}
            <span className={`${T.label} whitespace-nowrap font-semibold ${T.ink2}`}>{label}</span>
          </span>
          {meta && <span className="flex shrink-0 items-center gap-2">{meta}</span>}
        </div>
      )}
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${head ? "mt-2" : ""} ${bodyClassName}`}>{children}</div>
    </div>
  );
}

/** A quiet tag for the header: "Sample", "Paused". */
export function Tag({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "accent" }) {
  return (
    <span
      className={`inline-flex h-5 items-center rounded-[6px] px-1.5 ${T.cap} font-semibold ${
        tone === "accent" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `bg-[var(--chip)] ${T.ink2}`
      }`}
    >
      {children}
    </span>
  );
}

/** "Live", with a pulsing dot (the pulse stops under reduced motion). */
export function LiveTag({ children = "Live" }: { children?: ReactNode }) {
  return (
    <span className={`flex items-center gap-1.5 ${T.cap} font-semibold ${T.ink2}`}>
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
      {children}
    </span>
  );
}

/* ---------- Controls ---------- */

/**
 * An icon button on a 32px hit area. `ghost` sits on the glass and shows a
 * glass chip on hover; `tint` always has the chip; `accent` is the one primary
 * action in a widget. Glyphs are 16px.
 */
export function IconButton({
  label,
  onClick,
  children,
  variant = "ghost",
  pressed,
  className = "",
  stop = true,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  variant?: "ghost" | "tint" | "accent";
  pressed?: boolean;
  className?: string;
  /** Keep the click from reaching a draggable or clickable parent. */
  stop?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={(e) => {
        if (stop) e.stopPropagation();
        onClick();
      }}
      onPointerDown={stop ? (e) => e.stopPropagation() : undefined}
      className={`wq-btn is-${variant} grid h-8 w-8 shrink-0 place-items-center rounded-[8px] ${className}`}
    >
      {children}
    </button>
  );
}

/** Fluent glyphs inside controls are drawn at one size. */
export const GLYPH: CSSProperties = { width: 16, height: 16 };

export type Segment<V extends string> = { value: V; label: string; icon?: ReactNode; aria?: string };

/**
 * A segmented control: equal segments, a pill that slides under the picked
 * one (transform only, on the motion spring: .mo-pill), 28px or 32px tall.
 * Arrow keys move between segments.
 */
export function SegmentedControl<V extends string>({
  options,
  value,
  onChange,
  label,
  height = 28,
  className = "",
  stop = true,
}: {
  options: Segment<V>[];
  value: V;
  onChange: (v: V) => void;
  label: string;
  height?: 28 | 32;
  className?: string;
  stop?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = options.length;
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (at + d + n) % n;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      onClick={stop ? (e) => e.stopPropagation() : undefined}
      onPointerDown={stop ? (e) => e.stopPropagation() : undefined}
      className={`wq-seg relative grid shrink-0 rounded-[10px] p-[2px] ${height === 32 ? "h-8" : "h-7"} ${className}`}
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
    >
      <span
        className="wq-seg-pill mo-pill absolute bottom-[2px] left-[2px] top-[2px] rounded-[8px]"
        style={{ width: `calc((100% - 4px) / ${n})`, transform: `translateX(${at * 100}%)` }}
        aria-hidden
      />
      {options.map((o, i) => {
        const on = i === at;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.aria}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`wq-seg-btn relative z-[1] flex min-w-0 items-center justify-center gap-1.5 rounded-[8px] px-2.5 ${T.label} font-semibold ${on ? "is-on" : ""}`}
          >
            {o.icon && <span className="grid shrink-0 place-items-center">{o.icon}</span>}
            <span className="truncate">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Small readings ---------- */

/** A thin bar for a share: 4px by default, accent on a soft track. */
export function Meter({ p, h = 4, tone = "var(--accent)", className = "" }: { p: number; h?: number; tone?: string; className?: string }) {
  return (
    <span className={`relative block w-full overflow-hidden rounded-full bg-[rgb(var(--ink-rgb)/0.14)] ${className}`} style={{ height: h }} aria-hidden>
      <span className="absolute inset-y-0 left-0 block w-full origin-left rounded-full" style={{ background: tone, transform: `scaleX(${Math.max(0, Math.min(1, p))})` }} />
    </span>
  );
}

/** A label above a number, for stat rows. */
export function StatCell({ k, v, className = "" }: { k: ReactNode; v: ReactNode; className?: string }) {
  return (
    <span className={`flex min-w-0 flex-col ${className}`}>
      <span className={`${T.label} ${T.ink2} truncate`}>{k}</span>
      <span className={`${T.d18} ${T.ink} truncate`}>{v}</span>
    </span>
  );
}

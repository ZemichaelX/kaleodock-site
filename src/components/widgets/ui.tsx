"use client";

/**
 * Widget controls and the older type scale: the AA accent, the interactive
 * icon button and segmented control the live widgets use, and T (the type
 * classes the older catalogue previews in ./mini and Control Center read).
 * Round 16: the live widgets moved to the shared WidgetFrame (./frame), which
 * owns every widget's layout and spacing; the old frame, Tag, LiveTag, Meter
 * and StatCell that lived here are gone.
 *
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
      className={`wq-seg is-calm relative grid shrink-0 rounded-[10px] p-[2px] ${height === 32 ? "h-8" : "h-7"} ${className}`}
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

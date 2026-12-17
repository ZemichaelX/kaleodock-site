"use client";

/**
 * The working versions of the frame's parts, for the detail view only (see
 * ./context.tsx). Each draws the same spans and classes as the picture in
 * ../frame/parts.tsx, so a face keeps its spacing to the pixel; it adds a role,
 * a tab stop, keys and local state. Nothing here leaves the page.
 */

import { motion, useMotionValue, useTransform } from "framer-motion";
import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { KitStopSolid16 } from "@/components/icons/kitset/KitStopSolid16";
import { KitStopSolid20 } from "@/components/icons/kitset/KitStopSolid20";
import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { PlayPause } from "@/components/motion";
import { SLOSH, useDetail } from "./context";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** A bar's share as CSS variables: --p (a percentage, for the knob) and --pn (0 to 1, for the fill's scaleX). */
export const bar = (p: number, rest?: Record<string, string | number>) => ({ "--p": `${Math.round(clamp(p) * 1000) / 10}%`, "--pn": Math.round(clamp(p) * 1000) / 1000, ...rest }) as CSSProperties;
/** Space and Enter press a span that acts as a button. */
const pressKey = (e: KeyboardEvent, go: () => void) => {
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    e.stopPropagation();
    go();
  }
};

/** Toggle: a switch that flips. */
export function LiveToggle({ on, label = "Switch" }: { on: boolean; label?: string }) {
  const [v, setV] = useState(on);
  return (
    <span className="wf-toggle wdv-ctl" data-on={v ? "" : undefined} role="switch" aria-checked={v} aria-label={label} tabIndex={0} onClick={() => setV(!v)} onKeyDown={(e) => pressKey(e, () => setV(!v))}>
      <span className="wf-toggle-knob" />
    </span>
  );
}

/** Check: ticks. Its row (the Row it sits in) dims and strikes its text through, in CSS. */
export function LiveCheck({ on, glyph }: { on: boolean; glyph: (on: boolean) => ReactNode }) {
  const [v, setV] = useState(on);
  return (
    <span className="wdv-check wdv-ctl" role="checkbox" aria-checked={v} aria-label="Done" tabIndex={0} data-on={v ? "" : undefined} data-was={on ? "" : undefined} onClick={() => setV(!v)} onKeyDown={(e) => pressKey(e, () => setV(!v))}>
      {glyph(v)}
    </span>
  );
}

/** Segmented: a radio group, arrow keys move. */
export function LiveSegmented({ items, on, full }: { items: string[]; on: number; full?: boolean }) {
  const [v, setV] = useState(on);
  const key = (e: KeyboardEvent<HTMLSpanElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return pressKey(e, () => {});
    e.preventDefault();
    e.stopPropagation();
    const n = (v + d + items.length) % items.length;
    setV(n);
    (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
  };
  return (
    <span className={`wf-seg ${full ? "is-full" : ""}`} role="radiogroup" aria-label={items.join(" or ")}>
      {items.map((t, i) => (
        <span key={t} className="wf-seg-item wf-label wdv-ctl" role="radio" aria-checked={i === v} tabIndex={i === v ? 0 : -1} data-on={i === v ? "" : undefined} onClick={() => setV(i)} onKeyDown={key}>
          {t}
        </span>
      ))}
    </span>
  );
}

/**
 * A horizontal drag on a bar: pointer (captured, so it keeps working off the bar)
 * and keys (arrows 2%, Page keys 10%, Home, End). `scale` is the bar's on-screen
 * scale (the detail view may draw the widget smaller), read from its box.
 */
function useBarDrag(value: number, onChange: (p: number) => void, inset = 0) {
  const track = useRef<HTMLSpanElement>(null);
  const [drag, setDrag] = useState(false);
  const at = useCallback(
    (x: number) => {
      const r = track.current?.getBoundingClientRect();
      if (!r || !r.width) return;
      onChange(clamp((x - r.left - inset) / (r.width - inset * 2)));
    },
    [onChange, inset],
  );
  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLSpanElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      // Focus for the keys that follow, without the keyboard ring.
      (e.currentTarget as HTMLElement).focus({ preventScroll: true, focusVisible: false } as FocusOptions);
      setDrag(true);
      at(e.clientX);
    },
    onPointerMove: (e: PointerEvent<HTMLSpanElement>) => {
      if (drag) at(e.clientX);
    },
    onPointerUp: () => setDrag(false),
    onPointerCancel: () => setDrag(false),
    onKeyDown: (e: KeyboardEvent<HTMLSpanElement>) => {
      const step = { ArrowRight: 0.02, ArrowUp: 0.02, ArrowLeft: -0.02, ArrowDown: -0.02, PageUp: 0.1, PageDown: -0.1 }[e.key];
      const to = e.key === "Home" ? 0 : e.key === "End" ? 1 : step !== undefined ? clamp(Math.round((value + step) * 100) / 100) : null;
      if (to === null) return;
      e.preventDefault();
      e.stopPropagation();
      onChange(to);
    },
  };
  return { track, drag, handlers };
}

/** Slider: the Figma slider (4 px track, 16 px knob that grows to 20 on hover with a soft halo), dragging. */
export function LiveSlider({ p, bind, label, tone }: { p: number; bind?: string; label: string; tone: string }) {
  const d = useDetail();
  const [own, setOwn] = useState(p);
  const value = bind && bind in d.values ? d.values[bind] : own;
  const set = useCallback(
    (v: number) => {
      setOwn(v);
      if (bind) d.setValue(bind, v);
    },
    [bind, d],
  );
  // The knob's centre runs from 8 in to 8 from the end, so it never leaves the bar.
  const { track, drag, handlers } = useBarDrag(value, set, 8);
  return (
    <span
      ref={track}
      className="wf-slider wdv-ctl"
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={`${Math.round(value * 100)}%`}
      tabIndex={0}
      data-drag={drag ? "" : undefined}
      style={bar(value, { "--wf-slider-fill": tone })}
      {...handlers}
    >
      <span className="wf-slider-track">
        <span className="wf-slider-fill" />
      </span>
      <span className="wf-slider-knob" />
    </span>
  );
}

/** Progress: a track's progress. Moves with the run, drags to scrub. */
export function LiveProgress({ p, h, label }: { p: number; h: number; label: string }) {
  const d = useDetail();
  const run = d.run;
  const total = run?.total ?? 0;
  const value = run && total ? run.value / total : p;
  const seek = useCallback((v: number) => run?.seek(v * total), [run, total]);
  const { track, drag, handlers } = useBarDrag(value, seek);
  return (
    <span
      ref={track}
      className="wf-progress wdv-ctl"
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(total)}
      aria-valuenow={Math.round(run?.value ?? 0)}
      tabIndex={0}
      data-drag={drag ? "" : undefined}
      style={bar(value, { height: h })}
      {...handlers}
    >
      <span className="wf-progress-fill" />
    </span>
  );
}

/** The accent IconButton: the widget's primary action, play and pause. */
export function LivePrimary({ size, children }: { size: 32 | 40; children?: ReactNode }) {
  const d = useDetail();
  const run = d.run;
  if (!run) return <PressOnly size={size}>{children}</PressOnly>;
  if (run.record)
    return (
      <span className="wf-ibtn wdv-ctl wdv-press" data-size={size} data-accent="" role="button" aria-label={run.running ? "Stop recording" : "Record"} aria-pressed={run.running} tabIndex={0} onClick={run.toggle} onKeyDown={(e) => pressKey(e, run.toggle)}>
        {run.running ? size === 40 ? <KitStopSolid20 /> : <KitStopSolid16 /> : children}
      </span>
    );
  const label = run.running ? (run.kind === "track" ? "Pause the sample track" : "Pause") : run.kind === "track" ? "Play the sample track" : "Start";
  return (
    <span className="wf-ibtn wdv-ctl wdv-press" data-size={size} data-accent="" role="button" aria-label={label} aria-pressed={!run.running} tabIndex={0} onClick={run.toggle} onKeyDown={(e) => pressKey(e, run.toggle)}>
      <PlayPause playing={run.running} size={size === 40 ? 20 : 16} />
    </span>
  );
}

/** Any other button: hover and pressed states, does nothing (the board's "Everywhere" row). */
function PressOnly({ size, children }: { size: 32 | 40; children?: ReactNode }) {
  return (
    <span className="wf-ibtn wdv-press" data-size={size} data-accent="" aria-hidden>
      {children}
    </span>
  );
}

/**
 * The countdown's ring as its pause button: hover shows Pause in the ring, a click
 * or Space pauses and carries on; paused, the ring dims and the time holds.
 */
export function LiveRing({ d: dia, children, ring }: { d: number; children?: ReactNode; ring: (p: number) => ReactNode }) {
  const d = useDetail();
  const run = d.run!;
  const p = run.total ? run.value / run.total : 0;
  return (
    <span
      className="wf-ring wdv-ctl wdv-ring"
      style={{ width: dia, height: dia }}
      role="button"
      aria-label={run.running ? "Pause the timer" : "Carry on"}
      aria-pressed={!run.running}
      tabIndex={0}
      data-paused={run.running ? undefined : ""}
      onClick={run.toggle}
      onKeyDown={(e) => pressKey(e, run.toggle)}
    >
      {ring(p)}
      {children && <span className="wf-ring-in wdv-ring-in">{children}</span>}
      {run.running && (
        <span className="wdv-ring-pause wf-label" aria-hidden>
          <KitPauseSolid16 />
          Pause
        </span>
      )}
    </span>
  );
}

/* ---------- Liquid (battery slosh) ---------- */

/** A wavy surface line, `w` wide, for a liquid of width `w` (amplitude 1.5, period about 30). */
function wave(w: number) {
  const n = Math.max(2, Math.round(w / 30));
  const step = w / n;
  let d = `M0 2`;
  for (let i = 0; i < n; i++) {
    const x = i * step;
    d += ` C${(x + step / 3).toFixed(1)} 0.5 ${(x + (2 * step) / 3).toFixed(1)} 3.5 ${(x + step).toFixed(1)} 2`;
  }
  return d;
}

/**
 * The battery liquid (Figma Battery 64:1849 S and M, round 17 battery tile): the
 * fill in the accent at half strength under a light wave, in a well. In the detail
 * view, when the widget is dragged, the surface tilts with the drag on the slosh
 * spring and settles when it is dropped. Outside it, and with reduced motion, it
 * stays level. Transform only. Without `h` it fills the height of the row it sits in.
 */
export function Liquid({ level, w, h, radius = 12 }: { level: number; w: number; h?: number; radius?: 8 | 12 }) {
  const d = useDetail();
  const zero = useMotionValue(0);
  const tilt = d.tilt ?? zero;
  const rotate = useTransform(tilt, (t) => Math.max(-SLOSH.max, Math.min(SLOSH.max, t)));
  // At rest the liquid is exactly the well below its level. Tilted, it grows about the
  // middle of its surface so the well's corners stay covered (the well clips it).
  const scale = useTransform(tilt, (t) => 1 + (Math.min(SLOSH.max, Math.abs(t)) / SLOSH.max) * 0.9);
  const top = `${Math.round((1 - clamp(level)) * 1000) / 10}%`;
  return (
    <span className={`wf-liquid ${h ? "" : "is-fill"}`} style={{ width: w, height: h, borderRadius: radius }} data-low={level <= 0.08 ? "red" : level <= 0.22 ? "amber" : undefined} aria-hidden>
      <motion.span className="wf-liquid-body" style={{ top, rotate, scale }}>
        <svg className="wf-liquid-wave" width="100%" height={4} viewBox={`0 0 ${w} 4`} preserveAspectRatio="none">
          <path d={`${wave(w)} V4 H0 Z`} className="wf-liquid-top" />
          <path d={wave(w)} className="wf-liquid-rim" />
        </svg>
        <span className="wf-liquid-fill" />
      </motion.span>
    </span>
  );
}

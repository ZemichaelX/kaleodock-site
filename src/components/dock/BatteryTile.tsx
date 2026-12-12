"use client";

import { motion, useMotionValue, useSpring, useTransform, animate } from "framer-motion";
import { forwardRef, useEffect, useId, useRef, type PointerEvent as ReactPointerEvent } from "react";
import {
  Battery020Regular,
  Battery1020Regular,
  Battery120Regular,
  Battery220Regular,
  Battery320Regular,
  Battery420Regular,
  Battery520Regular,
  Battery620Regular,
  Battery720Regular,
  Battery820Regular,
  Battery920Regular,
  BatteryCharge020Regular,
  BatteryCharge1020Regular,
  BatteryCharge120Regular,
  BatteryCharge220Regular,
  BatteryCharge320Regular,
  BatteryCharge420Regular,
  BatteryCharge520Regular,
  BatteryCharge620Regular,
  BatteryCharge720Regular,
  BatteryCharge820Regular,
  BatteryCharge920Regular,
} from "@fluentui/react-icons";
import type { BatteryStyle } from "@/lib/dockSetup";

/**
 * Round 16: the dock's battery tile (Figma Dock tile/Battery, 424:22780; drag
 * 433:24446; motion 392:21289).
 *
 * - Liquid (default): the charge as liquid in Glass Clear, its surface a gentle
 *   wave; the number sits on a frosted lens (56 x 22 in the full tile, 22 x 22
 *   with the battery glyph in the icon tile), the liquid showing on both sides.
 *   Colour: the Scene's accent above 22%, amber at 22% and below, red at 8% and below (round 22).
 *   The liquid layer is more see-through the fuller it is (100% 0.34, 82% 0.42,
 *   64% 0.52, 22% 0.82, 8% 0.85, in between interpolated).
 * - Charging: a bolt and a slow wave (the surface moves -32px over 6 s, looped,
 *   CSS, paused off screen). Plugged in at 100%: flat, still.
 * - A level change moves the liquid by translateY (600 ms).
 * - Drag (pointer): the tile follows the pointer and lifts (scale 1.06, 180 ms);
 *   the liquid's surface rotates against the drag, drag speed x 0.03 deg per
 *   px/s, at most 18 deg, and slides up to 3px back; on the drop it springs
 *   level (stiffness 260, damping 14: one overshoot, flat in about 900 ms) and
 *   the tile goes home. Reduced motion: no slosh, no wave. No trail: the drag
 *   frames' ghost trail is an illustration only.
 * - Ring and Dots: the same colours, never slosh.
 * - Round 16 review (owner): collapsed to icon-only, the Liquid battery is the same
 *   neutral icon tile as Wi-Fi and Sound: the Windows battery glyph (Fluent, one
 *   step per 10%) in the tile's ink, no liquid and no accent, so it never reads as
 *   "selected". Low and critical colour the glyph (amber, red); charging shows the
 *   charging glyph. The liquid, its lens, the charging wave and the slosh belong to
 *   the full tile (Figma Dock tile/Battery, Style=Liquid, Layout=Full).
 * Only transform and opacity move.
 */

export type BatteryLook = { level: number; charging: boolean; style: BatteryStyle; layout: "full" | "icon"; reduced: boolean };

const STOPS: [number, number][] = [
  [8, 0.85],
  [22, 0.82],
  [64, 0.52],
  [82, 0.42],
  [100, 0.34],
];
/** The liquid layer's opacity for a level (Figma round 18, part 0). */
export function liquidOpacity(level: number) {
  if (level <= STOPS[0][0]) return STOPS[0][1];
  for (let i = 1; i < STOPS.length; i++) {
    const [a, oa] = STOPS[i - 1];
    const [b, ob] = STOPS[i];
    if (level <= b) return oa + ((ob - oa) * (level - a)) / (b - a);
  }
  return STOPS[STOPS.length - 1][1];
}
export function levelTone(level: number): "ok" | "low" | "crit" {
  // Round 22 (design rules): amber (level/low) at 22% and below, red (level/critical) at 8% and below.
  return level <= 8 ? "crit" : level <= 22 ? "low" : "ok";
}

const H = 40;
const AMP = 1.2;
const AMP_CHARGING = 2.1;

/** A wave along y = 4 with a 32px period (16px half waves), then down to the bottom. */
function wave(w: number, amp: number, h: number) {
  let d = `M0 4`;
  for (let x = 0, s = -1; x < w; x += 16, s = -s) d += ` Q${x + 8} ${4 + s * amp} ${x + 16} 4`;
  return { fill: `${d} V${h} H0 Z`, top: d };
}

const LEVEL_GLYPHS = [Battery020Regular, Battery120Regular, Battery220Regular, Battery320Regular, Battery420Regular, Battery520Regular, Battery620Regular, Battery720Regular, Battery820Regular, Battery920Regular, Battery1020Regular];
const CHARGE_GLYPHS = [BatteryCharge020Regular, BatteryCharge120Regular, BatteryCharge220Regular, BatteryCharge320Regular, BatteryCharge420Regular, BatteryCharge520Regular, BatteryCharge620Regular, BatteryCharge720Regular, BatteryCharge820Regular, BatteryCharge920Regular, BatteryCharge1020Regular];

/** The icon tile's glyph: the Windows battery at the nearest 10%, 20px like Wi-Fi and Sound. */
function LevelGlyph({ level, charging }: { level: number; charging: boolean }) {
  const step = Math.max(0, Math.min(10, Math.round(level / 10)));
  const Glyph = (charging ? CHARGE_GLYPHS : LEVEL_GLYPHS)[step];
  return <Glyph className="td-bat-glyph" style={{ width: 20, height: 20 }} aria-hidden />;
}

/** Figma Tray icon/Charging/16 (the bolt), at 12. */
export function Bolt({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M6.75 1.125L2.8125 6.75H5.8125L5.25 10.875L9.1875 5.25H6.1875L6.75 1.125Z" stroke="currentColor" strokeWidth="1.125" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The liquid: a still or charging surface that only moves by transform. */
function Liquid({ level, charging, width, angle, slide, reduced }: { level: number; charging: boolean; width: number; angle: ReturnType<typeof useSpring>; slide: ReturnType<typeof useSpring>; reduced: boolean }) {
  const gid = useId().replace(/:/g, "");
  const full = charging && level >= 100;
  const amp = full ? 0 : charging ? AMP_CHARGING : AMP;
  const w = width * 3 + 32;
  const tall = H + 64;
  const { fill, top } = wave(w, amp, tall);
  const fillPx = 2 + (level / 100) * (H - 4);
  return (
    <span className="td-liquid pointer-events-none absolute inset-x-0 top-0 block" style={{ height: H, transform: `translateY(${H - fillPx - 4}px)`, opacity: liquidOpacity(level) }} aria-hidden>
      <motion.span className="absolute block" style={{ left: -width, width: width * 3, top: 0, height: tall, rotate: reduced ? 0 : angle, x: reduced ? 0 : slide, originX: 0.5, originY: "4px" }}>
        <span className={`td-wave absolute left-0 top-0 block ${charging && !full && !reduced ? "is-moving" : ""}`} data-loop={charging && !full && !reduced ? "" : undefined} style={{ width: w, height: tall }}>
          <svg width={w} height={tall} viewBox={`0 0 ${w} ${tall}`} fill="none">
            <defs>
              <linearGradient id={`lg${gid}`} x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
                <stop stopColor="#FBFAF7" stopOpacity="0.4" />
                <stop offset="0.7" stopColor="#FBFAF7" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={fill} fill="var(--bat)" />
            <path d={fill} fill={`url(#lg${gid})`} />
            <path d={top} transform="translate(0 0.9)" stroke="#FBFAF7" strokeOpacity="0.6" strokeWidth="1.5" />
          </svg>
        </span>
      </motion.span>
    </span>
  );
}

function Ring({ level, charging }: { level: number; charging: boolean }) {
  const r = 10.32;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid h-6 w-6 shrink-0 place-items-center" aria-hidden>
      <svg width="24" height="24" viewBox="0 0 24 24" className="absolute inset-0" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="12" cy="12" r={r} fill="none" stroke="var(--td-track)" strokeWidth="3.36" />
        <circle cx="12" cy="12" r={r} fill="none" stroke="var(--bat)" strokeWidth="3.36" strokeDasharray={`${(c * level) / 100} ${c}`} />
      </svg>
      {charging && <Bolt size={10} />}
    </span>
  );
}

function Dots({ level, size = 6, gap = 3 }: { level: number; size?: number; gap?: number }) {
  const on = Math.max(level > 0 ? 1 : 0, Math.ceil(level / 20));
  return (
    <span className="flex shrink-0 items-center" style={{ gap }} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="block rounded-full" style={{ width: size, height: size, background: i < on ? "var(--bat)" : "var(--td-track)" }} />
      ))}
    </span>
  );
}

/** The tile's face, for any look. Also used still (edit tray, review). */
export function BatteryFace({ look, angle, slide }: { look: BatteryLook; angle?: ReturnType<typeof useSpring>; slide?: ReturnType<typeof useSpring> }) {
  const { level, charging, style, layout, reduced } = look;
  const zero = useMotionValue(0);
  const still = useSpring(zero);
  const num = `${level}%`;
  // Collapsed: the neutral icon tile (no liquid, no lens).
  if (style === "liquid" && layout === "icon") return <LevelGlyph level={level} charging={charging} />;
  if (style === "liquid")
    return (
      <>
        <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px]" aria-hidden>
          <Liquid level={level} charging={charging} width={100} angle={angle ?? still} slide={slide ?? still} reduced={reduced} />
        </span>
        <span className="td-lens relative flex h-[22px] w-14 items-center justify-center gap-0.5">
          {charging && <Bolt />}
          <span className="td-num">{num}</span>
        </span>
      </>
    );
  if (style === "ring")
    return layout === "full" ? (
      <span className="flex items-center gap-2 px-3">
        <Ring level={level} charging={charging} />
        <span className="td-num">{num}</span>
      </span>
    ) : (
      <Ring level={level} charging={charging} />
    );
  return layout === "full" ? (
    <span className="flex items-center gap-1.5 px-3">
      {charging && <Bolt />}
      <Dots level={level} />
      <span className="td-num">{num}</span>
    </span>
  ) : (
    <span className="flex flex-col items-center gap-1">
      <span className="td-num text-[11px] leading-none">{charging ? <Bolt size={10} /> : level}</span>
      <Dots level={level} size={5} gap={2} />
    </span>
  );
}

type TileProps = {
  look: BatteryLook;
  label: string;
  /** A click (not a drag). */
  onActivate: (e: { detail: number }) => void;
  expanded?: boolean;
  controls?: string;
  /** Edit mode: no drag. */
  still: boolean;
};

/** The battery tile as a button: a click opens its panel, a drag sloshes the liquid. */
export const BatteryTile = forwardRef<HTMLButtonElement, TileProps>(function BatteryTile({ look, label, onActivate, expanded, controls, still }, ref) {
  const { level, style, layout, reduced } = look;
  const tone = levelTone(level);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lift = useMotionValue(1);
  const tilt = useMotionValue(0);
  const back = useMotionValue(0);
  // Figma 392:21289, Battery drag (slosh): stiffness 260, damping 14.
  const angle = useSpring(tilt, { stiffness: 260, damping: 14 });
  const slide = useSpring(back, { stiffness: 260, damping: 14 });
  const shadow = useTransform(lift, [1, 1.06], [0, 1]);
  const z = useTransform(lift, (v) => (v > 1.001 ? 60 : 0));
  const drag = useRef<{ id: number; x0: number; y0: number; on: boolean; lx: number; lt: number; idle: number; el?: HTMLElement } | null>(null);
  const moved = useRef(false);
  // Only the full Liquid tile has liquid to slosh (the icon tile is a glyph).
  const slosh = style === "liquid" && layout === "full" && !reduced;

  useEffect(() => () => window.clearTimeout(drag.current?.idle ?? 0), []);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (still || e.button !== 0) return;
    moved.current = false;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, lx: e.clientX, lt: e.timeStamp, idle: 0 };
    // A switch away from the window ends the drag (the tile goes home).
    window.addEventListener("blur", end, { once: true });
    // A release anywhere ends it too (in case the pointer capture was dropped).
    window.addEventListener("pointerup", end, { once: true });
    window.addEventListener("pointercancel", end, { once: true });
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.hypot(dx, dy) < 5) return;
      d.on = true;
      moved.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      // The hover card stays out of the way while the tile moves (CSS).
      d.el = e.currentTarget;
      d.el.setAttribute("data-drag", "");
      animate(lift, 1.06, { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] });
      if (slosh) tilt.set(dx > 0 ? 4 : -4);
    }
    // The tile follows the pointer, so the pointer stays on it; capture is taken again if something dropped it.
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    x.set(dx);
    y.set(dy);
    if (!slosh) return;
    const dt = Math.max(8, e.timeStamp - d.lt);
    const v = ((e.clientX - d.lx) / dt) * 1000;
    d.lx = e.clientX;
    d.lt = e.timeStamp;
    tilt.set(Math.max(-18, Math.min(18, v * 0.03)));
    back.set(-Math.sign(v) * Math.min(3, Math.abs(v) / 200));
    // The pointer rests: the surface settles.
    window.clearTimeout(d.idle);
    d.idle = window.setTimeout(() => {
      tilt.set(0);
      back.set(0);
    }, 150);
  };
  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    window.clearTimeout(d.idle);
    d.el?.removeAttribute("data-drag");
    tilt.set(0);
    back.set(0);
    animate(lift, 1, { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] });
    const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 34 };
    animate(x, 0, spring);
    animate(y, 0, spring);
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      data-tile="battery"
      data-level={tone}
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-controls={controls}
      className={`td-tile td-bat relative flex shrink-0 items-center justify-center rounded-[20px] is-${style} ${layout === "full" ? `gc-surface ${style === "liquid" ? "w-[100px]" : ""}` : "is-bare w-10"} h-10 touch-none select-none`}
      style={{ x, y, scale: lift, zIndex: z }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={(e) => {
        if (moved.current) {
          moved.current = false;
          e.preventDefault();
          return;
        }
        onActivate(e);
      }}
    >
      <motion.span className="td-lift pointer-events-none absolute inset-0 rounded-[20px]" style={{ opacity: shadow }} aria-hidden />
      <BatteryFace look={look} angle={angle} slide={slide} />
    </motion.button>
  );
});

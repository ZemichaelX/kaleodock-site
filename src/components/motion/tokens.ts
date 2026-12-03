import type { TargetAndTransition, Transition } from "framer-motion";
import { useReducedMotion } from "@/lib/state";

/**
 * One timing system for every micro-interaction: critically damped springs
 * (bounce 0, so nothing overshoots), 160 to 300ms, transform and opacity only.
 * The CSS side uses the same curve as `var(--mo-spring)` (globals.css, Round 9).
 */
export const SPRING: Transition = { type: "spring", duration: 0.26, bounce: 0 };
export const SPRING_FAST: Transition = { type: "spring", duration: 0.18, bounce: 0 };
export const INSTANT: Transition = { duration: 0 };
/** The gap between steps of a sequence (Wi-Fi bars, tiles that follow Airplane mode). */
export const STEP = 0.06;

/** True when changes should be instant: the visitor asked for reduced motion. */
export function useInstant(): boolean {
  return useReducedMotion();
}

/** The spring, or nothing when motion is reduced. */
export function useSpring(fast = false): Transition {
  return useInstant() ? INSTANT : fast ? SPRING_FAST : SPRING;
}

/**
 * How a glyph arrives and leaves. `from` is where it enters from, `to` is
 * where it goes when it leaves; both are blended against the resting state
 * (opacity 1, no transform).
 */
export type Preset = {
  from: TargetAndTransition;
  to: TargetAndTransition;
  /** transform-origin, when the motion grows from a point (a leaf from its stem). */
  origin?: string;
};

export const PRESETS = {
  /** A plain crossfade with a small scale: level changes, text swaps. */
  fade: { from: { opacity: 0, scale: 0.85 }, to: { opacity: 0, scale: 0.85 } },
  /** Pops in from small: mute, mic, a badge. */
  pop: { from: { opacity: 0, scale: 0.5 }, to: { opacity: 0, scale: 0.6 } },
  /** Glides in from the left and out to the right: Airplane mode. */
  glide: { from: { opacity: 0, x: -14 }, to: { opacity: 0, x: 14 } },
  /** Rotates in a quarter turn: the Do not disturb moon. */
  rotate: { from: { opacity: 0, rotate: -100, scale: 0.6 }, to: { opacity: 0, rotate: 40, scale: 0.8 } },
  /** Turns an eighth while it fades: the sun for Night light, brightness. */
  spin: { from: { opacity: 0, rotate: -45, scale: 0.8 }, to: { opacity: 0, rotate: 45, scale: 0.8 } },
  /** Grows from its base: the Battery saver leaf. */
  grow: { from: { opacity: 0, scale: 0.2 }, to: { opacity: 0, scale: 0.6 }, origin: "50% 90%" },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;

const REST: Record<string, number> = { opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 };

/** The resting values for the keys a preset moves. */
export function rest(p: Preset): TargetAndTransition {
  const out: Record<string, number> = {};
  for (const k of new Set([...Object.keys(p.from), ...Object.keys(p.to)])) out[k] = REST[k] ?? 0;
  return out as TargetAndTransition;
}

/** Keyframes from the preset's entry point to rest, so an enter always starts at `from`. */
export function enterFrames(p: Preset): TargetAndTransition {
  const r = rest(p) as Record<string, number>;
  const f = p.from as Record<string, number>;
  const out: Record<string, number[]> = {};
  for (const k of Object.keys(r)) out[k] = [f[k] ?? r[k], r[k]];
  return out as TargetAndTransition;
}

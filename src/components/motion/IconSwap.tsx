"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { INSTANT, PRESETS, SPRING, enterFrames, rest, useInstant, type Preset, type PresetName } from "./tokens";

const resolve = (p: PresetName | Preset): Preset => (typeof p === "string" ? PRESETS[p] : p);

/**
 * A fixed slot whose glyph changes with `k`: the old glyph leaves and the new
 * one arrives, overlapping, by the preset (fade, pop, glide, rotate, spin,
 * grow). The slot keeps its size, so nothing around it moves. Nothing
 * animates on first render.
 *
 *   <IconSwap k={muted ? "off" : "on"} preset="pop" size={16}>
 *     {muted ? <SpeakerMute16Regular /> : <Speaker216Regular />}
 *   </IconSwap>
 */
export function IconSwap({
  k,
  children,
  preset = "fade",
  size = 16,
  className = "",
  delay = 0,
}: {
  /** Changes when the glyph changes. */
  k: string;
  children: ReactNode;
  preset?: PresetName | Preset;
  /** The slot's width and height in px. */
  size?: number;
  className?: string;
  /** Seconds before the new glyph starts to move. */
  delay?: number;
}) {
  const p = resolve(preset);
  const instant = useInstant();
  const resting = useMemo(() => rest(p), [p]);
  const t = instant ? INSTANT : { ...SPRING, delay };
  return (
    <span className={`relative inline-block shrink-0 align-middle ${className}`} style={{ width: size, height: size }}>
      <AnimatePresence initial={false}>
        <motion.span
          key={k}
          className="absolute inset-0 grid place-items-center"
          style={{ transformOrigin: p.origin }}
          initial={p.from}
          animate={resting}
          exit={instant ? { opacity: 0, transition: INSTANT } : { ...p.to, transition: { ...SPRING, duration: 0.2 } }}
          transition={t}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * A glyph that is always mounted and shows or hides with `on`: it arrives
 * from the preset's `from` and leaves toward its `to`, so Airplane mode can
 * glide in from the left and out to the right. Nothing animates on mount.
 *
 *   <StateGlyph on={s.airplane} preset="glide"><Airplane20Filled /></StateGlyph>
 */
export function StateGlyph({
  on,
  children,
  preset = "fade",
  delay = 0,
  className = "",
  style,
}: {
  on: boolean;
  children: ReactNode;
  preset?: PresetName | Preset;
  /** Seconds before the motion starts (a sequence, like the tiles Airplane mode turns off). */
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const p = resolve(preset);
  const instant = useInstant();
  // Stable targets, so a parent re-render (a slider drag) never restarts the motion.
  const target = useMemo(() => (on ? enterFrames(p) : p.to), [on, p]);
  return (
    <motion.span
      className={`grid place-items-center ${className}`}
      style={{ transformOrigin: p.origin, ...style }}
      initial={false}
      animate={target}
      transition={instant ? INSTANT : { ...SPRING, delay }}
    >
      {children}
    </motion.span>
  );
}

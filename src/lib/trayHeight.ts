"use client";

import { motionValue } from "framer-motion";
import { useSyncExternalStore } from "react";

/**
 * Edit mode as one movement. A single motion value, `editLift`, is how far the
 * dock has risen; it is animated with one spring. The dock moves up by it and
 * the tray's position is derived from the same value, so the dock riding up and
 * the tray rising under it are one continuous motion, both ways.
 */
export const editLift = motionValue(0);
/** The tray's height, as a motion value for the tray's own transform. */
export const trayHeightMv = motionValue(0);

let height = 0;
const listeners = new Set<() => void>();

export function setTrayHeight(h: number) {
  if (h === height || !h) return;
  height = h;
  trayHeightMv.set(h);
  listeners.forEach((fn) => fn());
}

/** The tray's height; the last value is kept after it closes, for the way down. */
export function useTrayHeight(): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => height,
    () => 0,
  );
}

/** Gap between the tray's top and the dock's bottom while editing. */
export const TRAY_GAP = 12;

export const EDIT_SPRING = { type: "spring" as const, stiffness: 320, damping: 34, mass: 1 };

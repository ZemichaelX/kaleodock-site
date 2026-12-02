"use client";

import { useSyncExternalStore } from "react";

/*
 * Whether the page has scrolled past the top. A small store, so flipping it at
 * the start of a scroll re-renders only what reads it (the dock, the top nav),
 * not the whole page.
 */
let scrolledNow = false;
const listeners = new Set<() => void>();

export function setScrolled(v: boolean) {
  if (v === scrolledNow) return;
  scrolledNow = v;
  listeners.forEach((fn) => fn());
}

export function useScrolled(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => scrolledNow,
    () => false,
  );
}

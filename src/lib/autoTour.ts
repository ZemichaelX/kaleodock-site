"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** How long the page waits after the last input before a demo plays on its own again. */
export const IDLE_MS = 6000;

const EVENTS = ["pointerdown", "pointermove", "keydown", "touchstart", "focusin"];

/**
 * The input rule for every scripted demo on the page: any pointer, touch or
 * keyboard input inside `target` (or anywhere, with `window`) stops the demo
 * at once and hands over control. After IDLE_MS with no input it may play
 * again. Returns true while the visitor is in control. With `wheel`, scrolling
 * counts as input too (used for the page-wide phone loop; a section-level demo
 * ignores the wheel so scrolling past it does not pause it).
 *
 * Listeners are passive and the state flips at most twice per pause, so a
 * pointer moving over the section costs one timestamp write per event.
 */
export function useUserControl(target: RefObject<HTMLElement | null> | "window", { enabled = true, wheel = false }: { enabled?: boolean; wheel?: boolean } = {}): boolean {
  const [held, setHeld] = useState(false);
  const last = useRef(0);
  const heldRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    const el: HTMLElement | Window | null = target === "window" ? window : target.current;
    if (!el) return;
    let timer: number | undefined;
    const release = () => {
      const left = IDLE_MS - (performance.now() - last.current);
      if (left > 16) {
        timer = window.setTimeout(release, left);
        return;
      }
      timer = undefined;
      heldRef.current = false;
      setHeld(false);
    };
    const onInput = (e: Event) => {
      // A mouse that only moves over a demo still counts, but a synthetic
      // pointermove from scrolling under a resting cursor does not.
      if (e.type === "pointermove" && (e as PointerEvent).movementX === 0 && (e as PointerEvent).movementY === 0) return;
      last.current = performance.now();
      if (!heldRef.current) {
        heldRef.current = true;
        setHeld(true);
      }
      if (timer === undefined) timer = window.setTimeout(release, IDLE_MS);
    };
    const events = wheel ? [...EVENTS, "wheel"] : EVENTS;
    for (const t of events) el.addEventListener(t, onInput, { passive: true, capture: true });
    return () => {
      for (const t of events) el.removeEventListener(t, onInput, { capture: true });
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [target, enabled, wheel]);

  return held;
}

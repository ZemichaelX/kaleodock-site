"use client";

import { cancelFrame, frame, type FrameData } from "framer-motion";
import Lenis from "lenis";
import { useEffect } from "react";
import { debugFlag } from "./debugFlags";
import { useReducedMotion } from "./state";

/**
 * Smooth scrolling with Lenis, driven by Framer Motion's frame loop so scroll
 * position and scroll-linked animations update in the same frame. Off under
 * prefers-reduced-motion and on touch screens, where native scrolling is best.
 */

let lenis: Lenis | null = null;
let locked = false;

export function SmoothScroll() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || window.matchMedia("(hover: none)").matches || debugFlag("nolenis")) return;
    const l = new Lenis({
      autoRaf: false,
      lerp: 0.12,
      wheelMultiplier: 1,
      // Anchor links stop 24px above their target, clear of the dock.
      anchors: { offset: -24 },
      // Scrollable insides (the edit tray, menus) keep their own scrolling.
      prevent: (node) => node.closest?.("[data-lenis-prevent]") != null,
    });
    lenis = l;
    if (locked) l.stop();
    const update = (d: FrameData) => l.raf(d.timestamp);
    frame.update(update, true);
    return () => {
      cancelFrame(update);
      l.destroy();
      lenis = null;
    };
  }, [reduced]);
  return null;
}

/** Scrolls to a y position, smoothly unless motion is reduced. */
export function scrollToY(y: number, opts: { immediate?: boolean } = {}) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) lenis.scrollTo(y, { immediate: opts.immediate || reduced, force: true });
  else window.scrollTo({ top: y, behavior: opts.immediate || reduced ? "auto" : "smooth" });
}

/** Scrolls an element into view, clear of the dock. */
export function scrollToEl(el: Element | null, offset = -24) {
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) lenis.scrollTo(el as HTMLElement, { offset, immediate: reduced });
  else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}

/*
 * Freezes page scrolling (edit mode) without touching overflow: hiding the
 * root's overflow would stop the scroll-linked hero animations.
 */
const KEYS = new Set(["PageUp", "PageDown", "Home", "End", " ", "ArrowUp", "ArrowDown"]);
function block(e: Event) {
  const t = e.target as HTMLElement | null;
  if (t?.closest?.("[data-lenis-prevent]")) return;
  if (e instanceof KeyboardEvent) {
    if (!KEYS.has(e.key) || e.defaultPrevented) return;
    if (t && t !== document.body && t.closest("input, textarea, button, [role=radio], [contenteditable]")) return;
  }
  e.preventDefault();
}

export function lockScroll(on: boolean) {
  if (locked === on) return;
  locked = on;
  if (lenis) {
    if (on) lenis.stop();
    else lenis.start();
  }
  const opts: AddEventListenerOptions = { passive: false };
  for (const type of ["wheel", "touchmove", "keydown"] as const) {
    if (on) window.addEventListener(type, block, opts);
    else window.removeEventListener(type, block, opts);
  }
}

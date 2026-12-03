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
      anchors: { offset: -84 },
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

  // Reload and back/forward land where you were. The browser's own restoration
  // runs while the pinned hero and the lazily mounted sections are still settling
  // (and, with smooth scrolling on, as an animation Lenis then interrupts), so on
  // desktop it often landed far above. Instead we save the section you were in
  // and how far into it, and jump back there, instantly, as the layout settles.
  useEffect(() => {
    if (!("scrollRestoration" in history)) return;
    history.scrollRestoration = "manual";
    const save = () => {
      let at: { id: string; off: number } | null = null;
      let best = -Infinity;
      for (const sec of document.querySelectorAll<HTMLElement>("main section[id]")) {
        const top = sec.getBoundingClientRect().top;
        if (top <= 1 && top > best) {
          best = top;
          at = { id: sec.id, off: -top };
        }
      }
      try {
        sessionStorage.setItem(RESTORE_KEY, JSON.stringify({ path: location.pathname, y: window.scrollY, at }));
      } catch {}
    };
    window.addEventListener("pagehide", save);

    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(RESTORE_KEY);
      sessionStorage.removeItem(RESTORE_KEY);
    } catch {}
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    let saved: { path: string; y: number; at: { id: string; off: number } | null } | null = null;
    try {
      saved = raw ? JSON.parse(raw) : null;
    } catch {}
    const timers: number[] = [];
    let stop = () => {};
    if (saved && saved.path === location.pathname && !location.hash && (nav?.type === "reload" || nav?.type === "back_forward")) {
      let touched = false;
      const go = () => {
        if (touched) return;
        const el = saved.at && document.getElementById(saved.at.id);
        const y = el ? el.getBoundingClientRect().top + window.scrollY + saved.at!.off : saved.y;
        window.scrollTo({ top: y, behavior: "instant" });
        lenis?.scrollTo(y, { immediate: true, force: true });
      };
      // Stop correcting as soon as the visitor scrolls themselves.
      const hands = () => (touched = true);
      const kinds = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
      for (const k of kinds) window.addEventListener(k, hands, { passive: true, once: true });
      stop = () => kinds.forEach((k) => window.removeEventListener(k, hands));
      go();
      requestAnimationFrame(go);
      for (const ms of [150, 400, 900]) timers.push(window.setTimeout(go, ms));
      document.fonts?.ready.then(go);
    }
    return () => {
      window.removeEventListener("pagehide", save);
      timers.forEach(clearTimeout);
      stop();
    };
  }, []);
  return null;
}

const RESTORE_KEY = "kd-scroll-restore";

/** Scrolls to a y position, smoothly unless motion is reduced. */
export function scrollToY(y: number, opts: { immediate?: boolean } = {}) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) lenis.scrollTo(y, { immediate: opts.immediate || reduced, force: true });
  else window.scrollTo({ top: y, behavior: opts.immediate || reduced ? "auto" : "smooth" });
}

/** Scrolls an element into view, clear of the dock. */
export function scrollToEl(el: Element | null, offset = -84) {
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

"use client";

import { cancelFrame, frame, type FrameData } from "framer-motion";
import Lenis from "lenis";
import { useEffect } from "react";
import { debugFlag } from "./debugFlags";
import { onSceneSwitch, useReducedMotion } from "./state";
import { whenIdle } from "./idle";
import { mountAllSections } from "@/components/DeferredSection";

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
    // A wheel tick that can't scroll (already at the top or the bottom in its
    // direction) is dropped before Lenis sees it: no animation, no state, no
    // frames. Lenis's cached limit and target; no layout reads.
    let ref: Lenis | null = null;
    const l = new Lenis({
      autoRaf: false,
      virtualScroll: ({ deltaY, event }) => {
        const me = ref;
        if (!me || !event.type.includes("wheel")) return true;
        if (deltaY > 0 && me.targetScroll >= me.limit - 0.5) return false;
        if (deltaY < 0 && me.targetScroll <= 0.5) return false;
        return true;
      },
      lerp: 0.12,
      wheelMultiplier: 1,
      // Round 17c: Lenis's own ResizeObserver read scrollHeight the moment the page changed
      // size, and after a Scene switch the parked sections coming back change it: a forced
      // layout in the switch's frames (24 ms on the owner's GPU). We resize it ourselves
      // below, at idle and not while a switch settles.
      autoResize: false,
      // Round 25: in-page anchors are ours (scrollToAnchor, below): the heading lands 16px
      // under the nav, and late layout can't leave it short.
      anchors: false,
      // Scrollable insides (the edit tray, menus) keep their own scrolling.
      prevent: (node) => node.closest?.("[data-lenis-prevent]") != null,
    });
    ref = l;
    // Lenis toggles lenis-scrolling / lenis-smooth on <html> as it starts and
    // stops, and a class change on the root makes the browser restyle the page.
    // Nothing here styles those classes, so only the static "lenis" class stays
    // (it switches the page's CSS smooth scrolling off while Lenis runs).
    (l as unknown as { updateClassName: () => void }).updateClassName = () => {};
    lenis = l;
    // ?glassdebug: tests can read Lenis's state.
    if (/[?&]glassdebug\b/.test(window.location.search)) (window as unknown as { __lenis: Lenis }).__lenis = l;
    if (locked) l.stop();
    // Lenis moves the page inside its frame: tell whoever must read positions then (BackToTop).
    l.on("scroll", () => lenisScrollFns.forEach((fn) => fn()));
    // Lenis only needs frames while it is moving. A frame loop kept alive at rest
    // runs every frame forever (and every wheel tick at the top or the bottom of
    // the page restarts a no-op animation in it), so it runs from the first
    // scrollTo (wheel, anchors, our own calls) until Lenis has settled.
    let running = false;
    let idle = 0;
    const update = (d: FrameData) => {
      l.raf(d.timestamp);
      if (l.isScrolling) idle = 0;
      else if (++idle > 2) {
        cancelFrame(update);
        running = false;
      }
    };
    const kick = () => {
      idle = 0;
      if (running) return;
      running = true;
      // Lenis eases by the time since its last frame: after the loop has rested, that
      // gap is seconds long and the first frame would cover the whole distance (a
      // smooth scroll arriving in one jump). The restarted loop starts the clock afresh.
      (l as unknown as { time: number }).time = 0;
      frame.update(update, true);
    };
    const scrollTo = l.scrollTo.bind(l);
    l.scrollTo = (...args: Parameters<Lenis["scrollTo"]>) => {
      scrollTo(...args);
      if (l.isScrolling) kick();
    };
    // Its size: after the page's size changes, at idle, at least a second after the last
    // Scene switch (the sections coming back one per frame change the height meanwhile);
    // at once on a window resize, which is the visitor's own.
    let lastSwitch = 0;
    let queued = false;
    let timer = 0;
    // Round 25: the page's size as the ResizeObserver saw it (after layout, free to read). Lenis's
    // own resize reads scrollHeight and scrollWidth, and at idle after a Scene switch the
    // page's layout can be dirty, so that read forced a layout (the 16-switch test's one
    // remaining forced read). The idle step hands Lenis the observed size instead.
    let seen: { w: number; h: number } | null = null;
    const dims = (l as unknown as { dimensions: { width: number; height: number; scrollWidth: number; scrollHeight: number } }).dimensions;
    const applySeen = () => {
      if (!seen || !dims) return l.resize();
      dims.width = window.innerWidth;
      dims.height = window.innerHeight;
      dims.scrollWidth = Math.max(seen.w, dims.width);
      dims.scrollHeight = Math.max(seen.h, dims.height);
    };
    const resizeSoon = () => {
      if (queued) return;
      queued = true;
      const wait = Math.max(0, lastSwitch + 1000 - performance.now());
      timer = window.setTimeout(() =>
        whenIdle(() => {
          queued = false;
          if (performance.now() - lastSwitch < 1000) return resizeSoon();
          applySeen();
        }), wait);
    };
    const offSwitch = onSceneSwitch(() => {
      lastSwitch = performance.now();
    });
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        if (e.target !== document.documentElement) continue;
        const box = e.borderBoxSize?.[0];
        if (box) seen = { w: Math.round(box.inlineSize), h: Math.round(box.blockSize) };
      }
      resizeSoon();
    });
    ro.observe(document.documentElement);
    ro.observe(document.body);
    const onWindow = () => l.resize();
    window.addEventListener("resize", onWindow);
    return () => {
      cancelFrame(update);
      ro.disconnect();
      offSwitch();
      window.clearTimeout(timer);
      window.removeEventListener("resize", onWindow);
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

    // Section offsets, measured lazily when a position is saved after the page changed size.
    let marks: { id: string; top: number }[] = [];
    const measure = () => {
      marks = [...document.querySelectorAll<HTMLElement>("main section[id]")]
        .map((sec) => ({ id: sec.id, top: sec.getBoundingClientRect().top + window.scrollY }))
        .sort((x, y) => x.top - y.top);
    };
    // Round 17c: measured only when a position is saved (scrolling has stopped, or the page
    // is left), and only if the page's size changed since. A timer after every resize could
    // land in a Scene switch, after its writes, and force a full-page layout there.
    let stale = true;
    const ro = new ResizeObserver(() => {
      stale = true;
    });
    ro.observe(document.body);

    // Saved once scrolling has stopped for 200ms, and only when the position changed.
    // Section offsets are read here only after the page changed size (once, while still).
    let lastSaved = -1;
    const save = () => {
      const y = Math.round(window.scrollY);
      if (y === lastSaved) return;
      lastSaved = y;
      if (stale) {
        stale = false;
        measure();
      }
      let at: { id: string; off: number } | null = null;
      for (const m of marks) {
        if (m.top <= y + 1) at = { id: m.id, off: y - m.top };
        else break;
      }
      try {
        sessionStorage.setItem(RESTORE_KEY, JSON.stringify({ path: location.pathname, y, at }));
      } catch {}
    };
    let saveT: number | undefined;
    const onScroll = () => {
      window.clearTimeout(saveT);
      saveT = window.setTimeout(save, 200);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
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
        lenis?.resize();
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
      // The sections that load later (DeferredSection.tsx) mount first, so the saved
      // section and offset land on the real layout.
      void mountAllSections().then(go);
    }
    return () => {
      window.removeEventListener("pagehide", save);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(saveT);
      ro.disconnect();
      timers.forEach(clearTimeout);
      stop();
    };
  }, []);
  return null;
}

const RESTORE_KEY = "kd-scroll-restore";

/** Scrolls to a y position, smoothly unless motion is reduced. */
/** Called whenever Lenis moves the page (in its own frame, right after it scrolls), so positions read there are current. */
const lenisScrollFns = new Set<() => void>();
export function onLenisScroll(fn: () => void) {
  lenisScrollFns.add(fn);
  return () => {
    lenisScrollFns.delete(fn);
  };
}

/**
 * Lenis can miss a native scroll (a scrollbar drag, a scrollIntoView, a key) that
 * lands right after one of its own: it then animates from where it last was, which
 * reads as a jump. Before we scroll, an idle Lenis catches up with the real position.
 */
function syncLenis(l: Lenis) {
  if (!l.isScrolling && Math.abs(l.animatedScroll - l.actualScroll) > 1) l.scrollTo(l.actualScroll, { immediate: true, force: true });
}

export function scrollToY(y: number, opts: { immediate?: boolean } = {}) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) syncLenis(lenis);
  if (lenis) lenis.scrollTo(y, { immediate: opts.immediate || reduced, force: true });
  // "instant", not "auto": auto follows the page's CSS scroll-behavior, which is smooth while Lenis is off.
  else window.scrollTo({ top: y, behavior: opts.immediate || reduced ? "instant" : "smooth" });
}

/** Lenis re-reads the page's size (after sections mount, its cached limit would cut a scroll short). */
export function refreshScroll() {
  lenis?.resize();
}

/** Round 25: how far below the nav's bottom an anchor's heading lands. */
export const ANCHOR_GAP = 16;

/** The bottom of the fixed nav in px (76 from md up, 68 on phones), read once per anchor. */
function navBottom() {
  const n = document.querySelector(".topnav");
  return n ? Math.round(n.getBoundingClientRect().bottom) : 76;
}

/** A section's heading (what the visitor came for), or the element itself. */
function anchorHead(el: Element): Element {
  if (el.matches("h1, h2, h3")) return el;
  return el.querySelector("h1, h2") ?? el;
}

/**
 * Round 25 (owner: "the heading lands 16 px under the nav every time"): lands an anchor's
 * heading ANCHOR_GAP under the nav, in one scroll, smoothly unless reduced motion is on.
 *
 * Whatever lays out late above the target (a section mounting, an image, a desk scaling)
 * can move it while the scroll runs. Instead of aiming once and correcting on a timer, it
 * watches the page's size (ResizeObserver: callbacks run after layout, so reading the
 * heading's position there costs no extra layout) and re-aims the running scroll at the
 * heading's new place. When the scroll arrives it checks the heading and corrects any
 * leftover at once. It stops watching after 3 s, or as soon as the visitor scrolls.
 */
export function scrollToAnchor(el: Element) {
  // The logo's #top is the page's top, not the hero's heading.
  if (el.id === "top") return scrollToY(0);
  const head = anchorHead(el);
  const offset = -(navBottom() + ANCHOR_GAP);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let done = false;
  // The heading's place in the page from layout offsets, not its box on screen: a heading
  // that animates in (a few px of translate) would otherwise be aimed at mid-animation.
  const pageTop = (n: Element) => {
    let y = 0;
    for (let e = n as HTMLElement | null; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
    return y;
  };
  const target = () => pageTop(head) + offset;
  const settle = () => {
    if (done) return;
    const off = target() - window.scrollY;
    if (Math.abs(off) > 1) scrollToY(window.scrollY + off, { immediate: true });
  };
  const go = (immediate: boolean) => {
    refreshScroll();
    if (lenis) {
      syncLenis(lenis);
      lenis.scrollTo(target(), { immediate: immediate || reduced, force: true, onComplete: settle });
    } else {
      window.scrollTo({ top: target(), behavior: immediate || reduced ? "instant" : "smooth" });
    }
  };
  go(false);
  // Re-aim while the page changes under the scroll: its height, and every section's own
  // size (one above can shrink while one below grows, leaving the page's height the same).
  let first = true;
  const ro = new ResizeObserver(() => {
    if (first) return void (first = false);
    if (!done) go(false);
  });
  ro.observe(document.body);
  for (const s of document.querySelectorAll("main section[id], main [data-deferred]")) ro.observe(s);
  const stop = () => {
    if (done) return;
    done = true;
    ro.disconnect();
    for (const t of ["wheel", "touchstart", "keydown", "pointerdown"] as const) window.removeEventListener(t, stop, true);
  };
  for (const t of ["wheel", "touchstart", "keydown", "pointerdown"] as const) window.addEventListener(t, stop, { capture: true, passive: true });
  // Without Lenis (touch, reduced motion) there's no completion callback: check once the
  // native smooth scroll has had time to arrive.
  window.setTimeout(() => {
    if (!lenis) settle();
    stop();
  }, reduced ? 120 : 3000);
}

/** Kept for callers that land on a section after the page changed under it: the anchor landing. */
export function scrollToSettled(el: Element) {
  scrollToAnchor(el);
}

/** Scrolls an element into view, clear of the dock. */
export function scrollToEl(el: Element | null, offset = -84) {
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) syncLenis(lenis);
  if (lenis) lenis.scrollTo(el as HTMLElement, { offset, immediate: reduced });
  else el.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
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

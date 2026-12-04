"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { scrollToY } from "@/lib/smoothScroll";

/**
 * The page's scrollbar on mouse and trackpad screens (owner, round 9): Chrome
 * has no overlay scrollbar for the page, so the native one is hidden in CSS
 * (globals.css, "Round 9 fixes (widgets page, scrollbars)") and this draws a
 * thin thumb over the right edge instead. It shows while the page scrolls and
 * while the pointer is over the edge, and it drags.
 *
 * Cheap by design: no frame loop. The thumb's size is measured only when the
 * page or the window changes size (ResizeObserver); a scroll reads
 * window.scrollY and writes one transform. A wheel tick at the top or the
 * bottom of the page fires no scroll event, so it costs nothing.
 *
 * Touch screens keep the OS's own overlay scrollbar: nothing is drawn there.
 * The thumb is added inside the page's theme root (.experience), so it takes
 * the Scene's page ink.
 */

/** Gap above and below the thumb's track, in px. */
const INSET = 4;
/** The shortest thumb, in px. */
const MIN_THUMB = 36;
/** How long the thumb stays after the last scroll, in ms. */
const LINGER = 900;

export function OverlayScrollbar() {
  const path = usePathname();
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let teardown: (() => void) | null = null;
    const sync = () => {
      teardown?.();
      teardown = fine.matches ? mount() : null;
    };
    sync();
    fine.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      teardown?.();
    };
  }, [path]);
  return null;
}

function mount() {
  const host = document.querySelector<HTMLElement>(".experience") ?? document.body;
  const root = document.documentElement;
  const track = document.createElement("div");
  track.className = "kd-sbar";
  track.setAttribute("aria-hidden", "true");
  const thumb = document.createElement("div");
  thumb.className = "kd-sbar-thumb";
  const bar = document.createElement("div");
  bar.className = "kd-sbar-bar";
  thumb.appendChild(bar);
  track.appendChild(thumb);
  host.appendChild(track);

  // Sizes, refreshed only when the page or the window changes size.
  let trackH = 0;
  let thumbH = 0;
  let maxY = 0;
  let range = 0;
  let off = true;
  const place = () => {
    const t = maxY > 0 ? (Math.min(maxY, Math.max(0, window.scrollY)) / maxY) * range : 0;
    thumb.style.transform = `translate3d(0, ${t.toFixed(1)}px, 0)`;
  };
  const measure = () => {
    const vh = window.innerHeight;
    const docH = root.scrollHeight;
    maxY = docH - vh;
    const nowOff = maxY <= 1;
    if (nowOff !== off) {
      off = nowOff;
      track.toggleAttribute("data-off", off);
    }
    if (off) return;
    trackH = vh - INSET * 2;
    const h = Math.max(MIN_THUMB, Math.round((trackH * vh) / docH));
    if (h !== thumbH) {
      thumbH = h;
      thumb.style.height = `${h}px`;
    }
    range = trackH - thumbH;
    place();
  };

  // Shown while scrolling, then fades (no fade under reduced motion: CSS).
  let last = 0;
  let timer = 0;
  let shown = false;
  const hideLater = () => {
    const left = LINGER - (performance.now() - last);
    if (left > 16) {
      timer = window.setTimeout(hideLater, left);
      return;
    }
    timer = 0;
    shown = false;
    track.removeAttribute("data-active");
  };
  const onScroll = () => {
    if (off) return;
    place();
    last = performance.now();
    if (!shown) {
      shown = true;
      track.setAttribute("data-active", "");
    }
    if (!timer) timer = window.setTimeout(hideLater, LINGER);
  };

  // Drag the thumb; a press on the track pages towards the press.
  let drag: { id: number; y0: number; from: number } | null = null;
  const editing = () => document.querySelector(".kdock[data-editing]") != null;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || off || editing()) return;
    e.preventDefault();
    if (e.target instanceof Node && thumb.contains(e.target)) {
      // Stops a smooth scroll in flight (Lenis's too), so the drag starts from where the page is.
      scrollToY(window.scrollY, { immediate: true });
      drag = { id: e.pointerId, y0: e.clientY, from: window.scrollY };
      track.setPointerCapture(e.pointerId);
      track.setAttribute("data-drag", "");
      return;
    }
    const thumbTop = INSET + (maxY > 0 ? (window.scrollY / maxY) * range : 0);
    const dir = e.clientY < thumbTop ? -1 : 1;
    scrollToY(Math.min(maxY, Math.max(0, window.scrollY + dir * window.innerHeight * 0.9)));
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id || range <= 0) return;
    const top = drag.from + ((e.clientY - drag.y0) * maxY) / range;
    window.scrollTo({ top: Math.min(maxY, Math.max(0, top)), behavior: "instant" });
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    track.removeAttribute("data-drag");
    if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
  };

  const ro = new ResizeObserver(measure);
  ro.observe(root);
  ro.observe(document.body);
  window.addEventListener("resize", measure, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  track.addEventListener("pointerdown", onDown);
  track.addEventListener("pointermove", onMove);
  track.addEventListener("pointerup", onUp);
  track.addEventListener("pointercancel", onUp);
  measure();

  return () => {
    ro.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("scroll", onScroll);
    window.clearTimeout(timer);
    track.remove();
  };
}

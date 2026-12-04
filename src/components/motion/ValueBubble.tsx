"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/**
 * A small value bubble over a slider's thumb while it is dragged (or for a
 * moment after an arrow key). It follows the thumb by transform only: a
 * full-width layer slides by `p` of its own width, so nothing is measured.
 * It pops in from the thumb (scale and opacity, 150ms) and out again.
 *
 * Put it inside the slider's `relative` box. `inset` is the distance from
 * the box edge to the thumb's centre at either end (half the thumb), and
 * `lift` is the bubble's bottom above the box's bottom.
 *
 *   const bubble = useValueBubble();
 *   <span className="relative block h-8">
 *     <input type="range" {...bubble.bind} ... />
 *     <ValueBubble show={bubble.show} p={(v - min) / (max - min)} inset={8} lift={28}>{v}</ValueBubble>
 *   </span>
 */
export function ValueBubble({ show, p, inset = 8, lift = 28, children }: { show: boolean; p: number; inset?: number; lift?: number; children: ReactNode }) {
  return (
    <span className="mo-bubble-track pointer-events-none absolute z-10 block" style={{ left: inset, right: inset, bottom: lift }} aria-hidden>
      <span className="mo-bubble-pos block w-full" style={{ transform: `translateX(${Math.max(0, Math.min(1, p)) * 100}%)` }}>
        <span className="mo-bubble absolute bottom-0 left-0" data-show={show ? "" : undefined}>
          <span className="mo-bubble-body">{children}</span>
        </span>
      </span>
    </span>
  );
}

/**
 * When to show the bubble: from pointer down until the pointer is released
 * anywhere, and for 900ms after an arrow, Page or Home/End key.
 */
export function useValueBubble() {
  const [dragging, setDragging] = useState(false);
  const [keyed, setKeyed] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    if (!dragging) return;
    const up = () => setDragging(false);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
    };
  }, [dragging]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return {
    /** Show it now. */
    show: dragging || keyed,
    /** True only while a pointer holds the thumb: roll numbers `still` then. */
    dragging,
    bind: {
      onPointerDown: () => setDragging(true),
      onKeyDown: (e: KeyboardEvent) => {
        if (!/^(Arrow|Page|Home|End)/.test(e.key)) return;
        setKeyed(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setKeyed(false), 900);
      },
      onBlur: () => setKeyed(false),
    },
  };
}

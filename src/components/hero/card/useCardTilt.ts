"use client";

import { useEffect, useRef } from "react";
import { engine } from "@/lib/glass/engine";

/** The most the card leans, in degrees. Wider than tall, so it turns less on X. */
const MAX_Y = 1.8;
const MAX_X = 1.2;
const PERSPECTIVE = 1600;
/** How far the cursor sheen travels from the centre, as a share of the card. */
const SHEEN_TRAVEL = 0.32;
/** Each frame closes this share of the gap to the cursor: soft, never springy. */
const EASE = 0.16;
/**
 * A leaning layer is resampled by the compositor, which softens text, so the
 * card leans only while the cursor moves and settles flat (crisp) once it
 * rests this long. The highlight stays with the cursor.
 */
const REST_MS = 700;

/**
 * A slight lean toward the cursor and a highlight that follows it, so the card
 * reads as a slab of glass. rAF-driven, transform and opacity only, listeners
 * on the card alone. Off for touch, coarse pointers and reduced motion (the
 * caller passes `enabled` false), and the card snaps flat when it turns off.
 */
export function useCardTilt(enabled: boolean) {
  const tilt = useRef<HTMLDivElement>(null);
  const sheen = useRef<HTMLSpanElement>(null);
  const glint = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = tilt.current;
    const sh = sheen.current;
    const gl = glint.current;
    if (!el || !enabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let rect: DOMRect | null = null;
    let raf = 0;
    let rest = 0;
    // x, y: cursor from -1 to 1; o: highlight strength; t: how much of the lean is on.
    const cur = { x: 0, y: 0, o: 0, t: 0 };
    const tgt = { x: 0, y: 0, o: 0, t: 0 };

    const apply = () => {
      const lean = cur.t * cur.o;
      // The glass behind follows the card's box while it leans.
      if (lean >= 0.002 || el.style.transform) engine.kick(60);
      el.style.transform =
        lean < 0.002 ? "" : `perspective(${PERSPECTIVE}px) rotateX(${(-cur.y * MAX_X * lean).toFixed(3)}deg) rotateY(${(cur.x * MAX_Y * lean).toFixed(3)}deg)`;
      const w = rect?.width ?? 0;
      const h = rect?.height ?? 0;
      if (sh) {
        sh.style.transform = `translate3d(${(cur.x * w * SHEEN_TRAVEL).toFixed(1)}px, ${(cur.y * h * SHEEN_TRAVEL).toFixed(1)}px, 0)`;
        sh.style.opacity = cur.o.toFixed(3);
      }
      if (gl) {
        // The rim's glint sits under the cursor, at the edge nearest to it.
        gl.style.transform = `translate3d(${((cur.x * w) / 2).toFixed(1)}px, ${((cur.y * h) / 2).toFixed(1)}px, 0)`;
        gl.style.opacity = cur.o.toFixed(3);
      }
    };

    const loop = () => {
      raf = 0;
      cur.x += (tgt.x - cur.x) * EASE;
      cur.y += (tgt.y - cur.y) * EASE;
      cur.o += (tgt.o - cur.o) * EASE;
      cur.t += (tgt.t - cur.t) * EASE * 0.7;
      const done =
        Math.abs(tgt.x - cur.x) < 0.002 && Math.abs(tgt.y - cur.y) < 0.002 && Math.abs(tgt.o - cur.o) < 0.004 && Math.abs(tgt.t - cur.t) < 0.004;
      if (done) Object.assign(cur, tgt);
      apply();
      if (!done) raf = requestAnimationFrame(loop);
    };
    const run = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const fine = (e: PointerEvent) => e.pointerType === "mouse" || e.pointerType === "pen";
    const onEnter = (e: PointerEvent) => {
      if (!fine(e)) return;
      // Re-measured on the first real move of each visit (one layout read), so a
      // card that scrolled under a resting cursor never forces layout mid-scroll.
      if (cur.t * cur.o < 0.002) rect = null;
    };
    const onMove = (e: PointerEvent) => {
      if (!fine(e)) return;
      // Synthetic moves while the page scrolls under a resting cursor carry no movement.
      if (e.movementX === 0 && e.movementY === 0) return;
      if (!rect) rect = el.getBoundingClientRect();
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      tgt.x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1);
      tgt.y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1);
      tgt.o = 1;
      tgt.t = 1;
      window.clearTimeout(rest);
      rest = window.setTimeout(() => {
        tgt.t = 0;
        run();
      }, REST_MS);
      run();
    };
    const onLeave = () => {
      tgt.x = 0;
      tgt.y = 0;
      tgt.o = 0;
      tgt.t = 0;
      window.clearTimeout(rest);
      run();
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(rest);
      el.style.transform = "";
      if (sh) sh.style.opacity = "0";
      if (gl) gl.style.opacity = "0";
    };
  }, [enabled]);

  return { tilt, sheen, glint };
}

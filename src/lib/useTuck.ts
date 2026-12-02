"use client";

import { useEffect, useState } from "react";

/** Room the site dock takes at the bottom of the viewport, with a margin. */
const DOCK_ZONE = 96;

/**
 * True while a section with its own desktop and dock (marked data-has-dock)
 * covers more than half the viewport, or while that section's own dock
 * (marked data-own-dock) reaches into the strip the site dock sits in. The
 * site dock then tucks away so two docks never stack.
 */
export function useTuck(enabled: boolean): boolean {
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const vh = window.innerHeight;
      let hide = false;
      for (const el of document.querySelectorAll<HTMLElement>("[data-has-dock]")) {
        const r = el.getBoundingClientRect();
        const cover = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        if (cover > vh * 0.5) hide = true;
        if (!hide)
          for (const d of el.querySelectorAll<HTMLElement>("[data-own-dock]")) {
            const q = d.getBoundingClientRect();
            if (q.height > 0 && q.bottom > vh - DOCK_ZONE && q.top < vh) hide = true;
          }
        if (hide) break;
      }
      setTucked(hide);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [enabled]);
  return enabled && tucked;
}

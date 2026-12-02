"use client";

import { useEffect, useState } from "react";

/** Room the site dock takes at the bottom of the viewport, with a margin. */
const DOCK_ZONE = 96;

/**
 * True while a section with its own desktop and dock (marked data-has-dock)
 * covers more than half the viewport, or while that section's own dock
 * (marked data-own-dock), or anything that must stay clear of the site dock
 * (marked data-dock-clear), reaches into the strip the site dock sits in.
 * The site dock then tucks away so two docks never stack.
 *
 * Built on IntersectionObserver, so scrolling never reads layout.
 */
export function useTuck(enabled: boolean): boolean {
  const [cover, setCover] = useState(false);
  const [strip, setStrip] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const covers = new Map<Element, boolean>();
    const inStrip = new Map<Element, boolean>();
    let coverIO: IntersectionObserver | null = null;
    let stripIO: IntersectionObserver | null = null;
    let watched = "";
    const ids = new WeakMap<Element, number>();
    let nextId = 0;
    const idOf = (el: Element) => {
      let id = ids.get(el);
      if (id === undefined) {
        id = ++nextId;
        ids.set(el, id);
      }
      return id;
    };
    const any = (m: Map<Element, boolean>) => [...m.values()].some(Boolean);

    const build = () => {
      const vh = window.innerHeight;
      const hasDock = [...document.querySelectorAll("[data-has-dock]")];
      const clear = [...document.querySelectorAll("[data-own-dock], [data-dock-clear]")];
      // Keyed by element identity, so a remounted dock or section is watched again.
      const key = `${vh}|${hasDock.map(idOf).join(",")}|${clear.map(idOf).join(",")}`;
      if (key === watched) return;
      watched = key;
      coverIO?.disconnect();
      stripIO?.disconnect();
      covers.clear();
      inStrip.clear();
      // Fine thresholds so "more than half the viewport" is caught within a few pixels.
      const thresholds = Array.from({ length: 41 }, (_, i) => i / 40);
      coverIO = new IntersectionObserver(
        (entries) => {
          for (const e of entries) covers.set(e.target, e.isIntersecting && e.intersectionRect.height > vh * 0.5);
          setCover(any(covers));
        },
        { threshold: thresholds },
      );
      // The root is shrunk to the bottom strip where the site dock sits.
      stripIO = new IntersectionObserver(
        (entries) => {
          for (const e of entries) inStrip.set(e.target, e.isIntersecting && e.intersectionRect.height > 0);
          setStrip(any(inStrip));
        },
        { rootMargin: `-${Math.max(0, vh - DOCK_ZONE)}px 0px 0px 0px` },
      );
      hasDock.forEach((el) => coverIO!.observe(el));
      clear.forEach((el) => stripIO!.observe(el));
    };

    build();
    // Sections can mount later; look again after DOM changes settle.
    let t: number | undefined;
    const later = () => {
      window.clearTimeout(t);
      t = window.setTimeout(build, 400);
    };
    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true });
    const onResize = () => {
      watched = "";
      later();
    };
    window.addEventListener("resize", onResize);
    return () => {
      coverIO?.disconnect();
      stripIO?.disconnect();
      mo.disconnect();
      window.clearTimeout(t);
      window.removeEventListener("resize", onResize);
    };
  }, [enabled]);
  return enabled && (cover || strip);
}

"use client";

import { createElement, useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties } from "react";

/**
 * Below-the-fold sections, loaded later (round 11, performance).
 *
 * The page's HTML and first scripts carry the hero only. Each heavy section
 * below it is its own chunk and stands in as an empty block of about its real
 * height until it is needed:
 * - its code starts downloading on the first input (scroll, wheel, touch, key,
 *   pointer), so nothing below the hero costs anything before the visitor moves;
 * - after that first input, it mounts once it is within a screen of the viewport,
 *   so it is there before it scrolls in (no section below the hero can be in
 *   view before the visitor scrolls: the hero fills the first screen);
 * - an in-page link (#faq, /#setup), a page loaded with a hash, and scroll
 *   restoration mount every section first (mountAllSections), so they land on
 *   the real layout.
 * The placeholder carries the section's id, so a hash finds it even before then.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<any>;
type Loader = () => Promise<AnyComponent>;

const loaders = new Map<string, Loader>();
const loaded = new Map<string, AnyComponent>();
const pending = new Map<string, Promise<AnyComponent>>();

let everything = false;
/** Set by the first input: from then on a section near the viewport mounts. */
let moved = false;
const subscribers = new Set<() => void>();
const subscribe = (fn: () => void) => {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
};

function load(key: string): Promise<AnyComponent> {
  const hit = loaded.get(key);
  if (hit) return Promise.resolve(hit);
  let p = pending.get(key);
  if (!p) {
    p = loaders.get(key)!().then((C) => {
      loaded.set(key, C);
      return C;
    });
    pending.set(key, p);
  }
  return p;
}

/** Starts downloading every deferred section (no mounting). */
export function preloadSections() {
  return Promise.all([...loaders.keys()].map(load));
}

/** Loads and mounts every deferred section; resolves once they have rendered and laid out. */
export async function mountAllSections() {
  await preloadSections();
  if (!everything) {
    everything = true;
    subscribers.forEach((fn) => fn());
  }
  // Round 25: wait until React has actually put every section in (no placeholder left).
  // The old test (the page's height unchanged for three frames) passed while React was
  // still rendering them on a slow CPU, so an anchor aimed at a page that then grew by
  // 170px (the Pricing link landing short). Then the fonts. At most 4s; whatever still
  // moves after that, the anchor landing (scrollToAnchor) follows.
  const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
  const t0 = performance.now();
  while (document.querySelector("[data-deferred]") && performance.now() - t0 < 4000) await frame();
  if (document.fonts?.status !== "loaded") await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]);
  await frame();
}

/** True once mountAllSections has run, or when nothing is deferred (server render: false). */
const getAll = () => everything;
const getAllServer = () => false;
const getMoved = () => moved;

/**
 * A section that loads later. `id` is the section's own id (the placeholder
 * carries it until the section mounts); `height` its usual height in px on
 * phones and from md up, which the placeholder reserves.
 */
export function deferred<P extends object = Record<string, never>>(key: string, loader: () => Promise<ComponentType<P>>, { id, height }: { id: string; height: [number, number | string] }): ComponentType<P> {
  loaders.set(key, loader);
  function Deferred(props: P) {
    const all = useSyncExternalStore(subscribe, getAll, getAllServer);
    const active = useSyncExternalStore(subscribe, getMoved, getAllServer);
    const [near, setNear] = useState(false);
    const [C, setC] = useState<AnyComponent | null>(() => loaded.get(key) ?? null);
    const box = useRef<HTMLDivElement>(null);
    const want = all || (near && active);

    useEffect(() => {
      const el = box.current;
      if (!el || near) return;
      const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px 100% 0px" });
      io.observe(el);
      return () => io.disconnect();
    }, [near, C]);

    useEffect(() => {
      if (!want || C) return;
      let alive = true;
      load(key).then((Comp) => alive && setC(() => Comp));
      return () => {
        alive = false;
      };
    }, [want, C]);

    // Rendered straight away when mountAllSections has already loaded it (no extra frame).
    // The component comes from the module-level map: one identity per key, never
    // created here, so its state survives re-renders (createElement, not JSX, because
    // the static-components lint can't see that).
    const Ready = C ?? (want ? loaded.get(key) : undefined);
    if (Ready) return createElement(Ready, props);
    return <div ref={box} id={id} data-deferred={key} className="deferred-section" style={{ "--ph-m": `${height[0]}px`, "--ph-d": typeof height[1] === "number" ? `${height[1]}px` : height[1] } as CSSProperties} aria-hidden />;
  }
  Deferred.displayName = `Deferred(${key})`;
  return Deferred;
}

/**
 * Wires the triggers once per page: the first input preloads; in-page links,
 * a hash on arrival and hash changes mount everything first.
 */
export function useDeferredSections(scrollTo: (el: Element) => void) {
  useEffect(() => {
    if (loaders.size === 0) return;
    const INPUT = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    const onInput = () => {
      INPUT.forEach((t) => window.removeEventListener(t, onInput, true));
      moved = true;
      subscribers.forEach((fn) => fn());
      void preloadSections();
    };
    INPUT.forEach((t) => window.addEventListener(t, onInput, { capture: true, passive: true }));

    // An in-page link to a section: mount everything, then scroll to the real section.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
      // Buttons that are links only as a no-JS fallback (Get the app) handle their own click.
      if (!a || a.target === "_blank" || a.hasAttribute("data-own-click")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash || url.hash === "#") return;
      e.preventDefault();
      e.stopPropagation();
      const id = decodeURIComponent(url.hash.slice(1));
      // Round 25: every in-page link lands through the same path, mounted or not.
      void mountAllSections().then(() => {
        const el = document.getElementById(id);
        if (el) scrollTo(el);
        history.pushState(null, "", url.hash);
      });
    };
    document.addEventListener("click", onClick, true);

    // Arriving with a hash (from /widgets, a shared link): mount everything, then land on it.
    const onHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      void mountAllSections().then(() => {
        const el = document.getElementById(id);
        if (el) scrollTo(el);
      });
    };
    if (location.hash) onHash();
    window.addEventListener("hashchange", onHash);

    return () => {
      INPUT.forEach((t) => window.removeEventListener(t, onInput, true));
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHash);
    };
  }, [scrollTo]);
}

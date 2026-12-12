import { writeTones, type NavBand } from "./tone";

/**
 * Round 25c (owner): the nav's tone comes from what is under it, on every page, at every scroll.
 *
 * Bands are the surfaces the nav can sit over, each declaring its tone:
 * - every `section`, `header` and `footer` with a data-tone (the home sections, the /widgets
 *   header, the footer);
 * - anything marked `data-band`: "measured" for a surface whose tone is measured from its
 *   wallpaper (the home hero, the /wallpapers header: lib/tone.ts keeps that tone), "light" or
 *   "dark" for a fixed one (the closing band's night painting), or empty for "my data-tone"
 *   (the /widgets desks).
 * Over none of them, the nav takes the page's own tone (the root's data-tone).
 *
 * One IntersectionObserver whose root is the line through the nav's middle (the viewport less
 * all but that line), so the browser reports bands as they cross it: no layout is read while
 * scrolling (no getBoundingClientRect, no forced layout). The innermost band on the line wins
 * (a desk inside the page's main, a header inside a section). The answer goes through the one
 * writer, writeTones, which changes the nav's data-tone only when it differs.
 */
const BANDS = "[data-band], section[data-tone], header[data-tone], footer[data-tone]";

/** The nav's middle, from the top of the viewport: 16px down, then half of 52px (60px from md up). */
const navLine = () => (window.innerWidth >= 768 ? 46 : 42);

function bandOf(el: HTMLElement): NavBand {
  const v = el.getAttribute("data-band");
  if (v === "measured" || v === "light" || v === "dark") return v;
  const t = el.dataset.tone;
  return t === "light" || t === "dark" ? t : null;
}

export function watchNavBands(): () => void {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) return () => {};
  const on = new Set<HTMLElement>();
  const watched = new Set<HTMLElement>();
  let io: IntersectionObserver | null = null;
  let last: NavBand | undefined;

  const pick = () => {
    let best: HTMLElement | null = null;
    for (const el of on) {
      if (!el.isConnected) {
        on.delete(el);
        continue;
      }
      // The innermost: no other band on the line sits inside it.
      if (!best || best.contains(el)) best = el;
    }
    const band = best ? bandOf(best) : null;
    if (band === last) return;
    last = band;
    writeTones({ navBand: band });
  };

  const build = () => {
    io?.disconnect();
    on.clear();
    const y = navLine();
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) on.add(el);
          else on.delete(el);
        }
        pick();
      },
      { rootMargin: `${-y}px 0px ${-(window.innerHeight - y - 1)}px 0px`, threshold: 0 },
    );
    for (const el of watched) io.observe(el);
  };

  const collect = () => {
    for (const el of document.querySelectorAll<HTMLElement>(BANDS)) {
      if (watched.has(el) || el.closest(".topnav-wrap")) continue;
      watched.add(el);
      io?.observe(el);
    }
  };

  build();
  collect();

  // Sections that mount later (home's DeferredSection) are watched as they appear, once a frame.
  let queued = 0;
  const mo = new MutationObserver(() => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      for (const el of watched) if (!el.isConnected) watched.delete(el);
      collect();
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });

  // The line moves with the viewport's height and the nav's size: rebuild on resize (debounced).
  let t = 0;
  const onResize = () => {
    clearTimeout(t);
    t = window.setTimeout(build, 120);
  };
  window.addEventListener("resize", onResize);

  return () => {
    io?.disconnect();
    mo.disconnect();
    cancelAnimationFrame(queued);
    clearTimeout(t);
    window.removeEventListener("resize", onResize);
  };
}

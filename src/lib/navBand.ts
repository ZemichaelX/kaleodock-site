import { onLenisScroll } from "./smoothScroll";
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
 * The band under the line through the nav's middle, from spans measured after layout (see
 * watchNavBands): no layout is read while scrolling (no forced layout). The innermost band on the line wins
 * (a desk inside the page's main, a header inside a section). The answer goes through the one
 * writer, writeTones, which changes the nav's data-tone only when it differs.
 */
const BANDS = "[data-band], section[data-tone], header[data-tone], footer[data-tone]";

/** The nav's middle, from the top of the viewport: 16px down, then half of 52px (60px from md up). */
const navLine = () => (window.innerWidth >= 768 ? 46 : 42);

function bandOf(el: HTMLElement): NavBand {
  const v = el.getAttribute("data-band");
  if (v === "measured" || v === "light" || v === "dark") return v;
  // Round 25c: "mixed", a row of pictures in a dark section (the glass samples): light and dark
  // under the nav at once. The Light guard (62%) holds both inks over dark; the Dark one (55%)
  // turned a mid-grey slab over the bright pictures (4.3:1), so a mixed band is Light.
  if (v === "mixed") return "light";
  // Round 1R: "mixed-dark", bright pictures inside a dark section (the home Widgets teaser): the nav
  // stays Dark there, with its stronger guard (data-guard="strong", tone.css).
  if (v === "mixed-dark") return "dark";
  const t = el.dataset.tone;
  return t === "light" || t === "dark" ? t : null;
}

export function watchNavBands(): () => void {
  if (typeof window === "undefined" || !("ResizeObserver" in window)) return () => {};
  /*
   * Round 25c (owner answers): the tone is decided in the frame the page moves, not after it.
   * The IntersectionObserver this replaced reported a crossing after that frame was painted, so
   * a jump (an anchor link, a scroll step) showed one frame of the last band's tone: at the
   * guard's 55% a dark nav over a light section read 3.5:1 there (the old 72% fill hid it).
   * Now every scroll (the native event, and Lenis's own callback in the frame it moves the page)
   * picks the band under the nav's middle line from each band's span in document coordinates.
   * The spans are measured only when something changed size since the last measure (a
   * ResizeObserver on the bands, the body and the viewport marks them stale, reading nothing):
   * the read happens at that next scroll, never in a ResizeObserver callback (where the glass
   * engine's own writes in the same round would make it a forced layout, 70ms on a Scene switch),
   * and a Scene switch, which does not scroll, reads no layout at all.
   */
  const watched = new Set<HTMLElement>();
  let spans: { el: HTMLElement; top: number; bottom: number; left: number; right: number }[] = [];
  let navLeft = 0;
  let navRight = 0;
  let line = navLine();
  let last: string | undefined;

  let stale = true;
  const pick = () => {
    if (stale) measure();
    const y = window.scrollY + line;
    let best: HTMLElement | null = null;
    for (const sp of spans) {
      if (y < sp.top || y >= sp.bottom) continue;
      // The innermost: no other band on the line sits inside it.
      if (!best || best.contains(sp.el)) best = sp.el;
    }
    let band = best ? bandOf(best) : null;
    const strong = !!best && best.getAttribute("data-band") === "mixed-dark";
    // Round 25c: Dark only when the band is dark across the nav's whole width. A dark band
    // narrower than the nav (the /widgets desks at 1920) leaves the nav's ends over the light
    // page, where the Dark guard read 4.3:1 under the logo; the Light guard holds over both.
    // A "mixed-dark" band sits inside a dark section by its nature, so its sides are dark too.
    if (band === "dark" && best && !strong) {
      const sp = spans.find((x) => x.el === best);
      if (sp && (sp.left > navLeft + 1 || sp.right < navRight - 1)) band = "light";
    }
    const key = `${band}${strong ? "+strong" : ""}`;
    if (key === last) return;
    last = key;
    writeTones({ navBand: band, navGuard: strong ? "strong" : null });
  };

  const measure = () => {
    stale = false;
    const sy = window.scrollY;
    line = navLine();
    spans = [];
    for (const el of watched) {
      if (!el.isConnected) {
        watched.delete(el);
        ro.unobserve(el);
        continue;
      }
      const r = el.getBoundingClientRect();
      if (r.height > 0) spans.push({ el, top: r.top + sy, bottom: r.bottom + sy, left: r.left, right: r.right });
    }
    const nav = document.querySelector<HTMLElement>(".topnav");
    const nr = nav?.getBoundingClientRect();
    navLeft = nr ? nr.left : 0;
    navRight = nr ? nr.right : window.innerWidth;
  };
  const ro = new ResizeObserver(() => {
    stale = true;
  });
  ro.observe(document.documentElement);
  ro.observe(document.body);

  const collect = () => {
    for (const el of document.querySelectorAll<HTMLElement>(BANDS)) {
      if (watched.has(el) || el.closest(".topnav-wrap")) continue;
      watched.add(el);
      ro.observe(el);
    }
  };
  collect();

  // Sections that mount later (home's DeferredSection) are watched as they appear, once a frame.
  let queued = 0;
  const mo = new MutationObserver(() => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      collect();
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });

  window.addEventListener("scroll", pick, { passive: true });
  const offLenis = onLenisScroll(pick);
  // The first tone, once the page has laid out (mount, not a Scene switch).
  const first = requestAnimationFrame(() => requestAnimationFrame(pick));

  return () => {
    ro.disconnect();
    mo.disconnect();
    cancelAnimationFrame(queued);
    cancelAnimationFrame(first);
    window.removeEventListener("scroll", pick);
    offLenis();
  };
}

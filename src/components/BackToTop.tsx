"use client";

import { KitArrowUp20 } from "@/components/icons/kitset/KitArrowUp20";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { onLenisScroll, scrollToY } from "@/lib/smoothScroll";
import type { Tone } from "@/lib/tone";

/**
 * Back to top (round 10): a round glass button in the page's right-hand margin.
 *
 * - It shows once the page has scrolled about one screen and fades out again
 *   near the top. One IntersectionObserver on a marker one screen down, so
 *   there is no scroll listener for that.
 * - It sits in the site container's right margin, centred in it, where no
 *   section content lives, so it never covers a section's buttons. On phones
 *   the margin is too narrow: it sits 12px in from the edge, above the safe area.
 * - Near the end of the page it rides up with the footer, so it never covers
 *   the footer's links (only while the footer is on screen: one rect read per frame).
 * - It never stays over another control: while shown, it probes
 *   its centre and rim (elementsFromPoint), at most every 150 ms while the
 *   page scrolls and once when it stops; over a link, button, tab or
 *   input it fades out of the way (the edge-to-edge widget wall, a phone's
 *   full-width buttons) and comes back when the way is clear.
 * - Smooth scroll (instant with reduced motion, see scrollToY); a real button,
 *   so Tab, Enter and Space work.
 * - Round 25 (owner): it never sits over a card either (a box with its own fill, border, shadow,
 *   blur or picture that is narrower than the screen: a section's own full-width background is
 *   not one), probed the same way, and it is hidden while the closing call to action is on
 *   screen (an IntersectionObserver on the closing band).
 * - Round 25 (owner, docs/tone.md): its own glass surface, in the page's tone (data-tone, the
 *   "page" group: lib/tone.ts changes it with the Scene), with the protection fill of that tone,
 *   so its arrow reads over a dark or a light section alike.
 */
/** Which elements are cards, per element; cleared when the window resizes (widths change). */
let cardCache = new WeakMap<Element, boolean>();

/** A card: a box that draws something of its own and is narrower than the screen. */
function isCard(el: Element) {
  const hit = cardCache.get(el);
  if (hit !== undefined) return hit;
  let card = false;
  if (el !== document.documentElement && el !== document.body && el.getBoundingClientRect().width <= window.innerWidth - 4) {
    const s = getComputedStyle(el);
    const alpha = (c: string) => {
      const m = c.match(/[\d.]+/g);
      return !m ? 0 : m.length > 3 ? +m[3] : 1;
    };
    card =
      s.position !== "fixed" &&
      (/^(IMG|CANVAS|VIDEO|PICTURE)$/.test(el.tagName) ||
        alpha(s.backgroundColor) > 0.04 ||
        s.backgroundImage !== "none" ||
        s.boxShadow !== "none" ||
        (s.backdropFilter && s.backdropFilter !== "none") ||
        parseFloat(s.borderTopWidth) > 0 ||
        parseFloat(s.borderLeftWidth) > 0);
  }
  cardCache.set(el, card);
  return card;
}

export function BackToTop({ tone = "light" }: { /** Its tone in the server HTML: the page's. */ tone?: Tone }) {
  const [shown, setShown] = useState(false);
  // Hidden while the closing call to action (ClosingBand) is on screen.
  const [atEnd, setAtEnd] = useState(false);
  const [lift, setLift] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Shown while a marker one screen down the page is above the viewport's top.
    const mark = document.createElement("div");
    mark.setAttribute("aria-hidden", "true");
    // Its own 1px inside the first screen, so a page exactly one screen tall (capture mode) has nothing to scroll.
    mark.style.cssText = "position:absolute;left:0;top:calc(100svh - 1px);width:1px;height:1px;pointer-events:none;";
    document.body.appendChild(mark);
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(mark);
    return () => {
      io.disconnect();
      mark.remove();
    };
  }, []);

  useEffect(() => {
    const band = document.querySelector(".cband-wrap");
    if (!band) return;
    const io = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting));
    io.observe(band);
    return () => io.disconnect();
  }, []);

  // A layout effect: the first probe runs before the button is first painted, so
  // it never shows over a control even for a frame.
  useLayoutEffect(() => {
    if (!shown) return;
    const footer = document.querySelector("footer");
    let raf = 0;
    let footerOn = false;
    // Controls, and drag surfaces that ask for room ([data-btt-avoid]: the before-and-after frame).
    const INTERACTIVE = "a, button, input, select, textarea, [role=button], [role=tab], [role=radio], [role=slider], [data-btt-avoid]";
    // Overnight round (performance): a hit test needs the page's layout up to date, and live
    // widgets keep changing it, so each probe cost 30 to 160 ms at 4x CPU on /widgets (a full
    // layout of the page). While scrolling it probes at most every 150 ms, and once more when
    // scrolling stops; the button fades out of the way within that.
    let lastRim = -Infinity;
    let settle = 0;
    let restBottom = 0;
    const readRest = () => {
      const b = btn.current;
      // The button's resting bottom edge (CSS bottom, before any lift), read once and on resize.
      if (b) restBottom = window.innerHeight - parseFloat(getComputedStyle(b).bottom || "0");
    };
    readRest();
    const update = (rim = true) => {
      const b = btn.current;
      if (!b) return;
      const now = performance.now();
      if (!rim && now - lastRim < 150) return;
      rim = true;
      lastRim = now;
      let up = 0;
      // How far the footer's top reaches above that edge.
      if (footer && footerOn) up = Math.max(0, Math.round(restBottom - footer.getBoundingClientRect().top + 16));
      setLift(up);
      // Where the button will be (its resting box, lifted), probed at its centre and four inner points.
      const r = b.getBoundingClientRect();
      const y0 = restBottom - up - r.height;
      // Its centre and eight points just inside its round edge: a control reaching only under the rim counts too.
      const cx = r.left + r.width / 2;
      const cy = y0 + r.height / 2;
      const rad = (r.width / 2) * 0.94;
      const pts = [[cx, cy] as const, ...(rim ? Array.from({ length: 8 }, (_, k) => [cx + Math.cos((k * Math.PI) / 4) * rad, cy + Math.sin((k * Math.PI) / 4) * rad] as const) : [])];
      const hit = pts.some(([x, y]) =>
        document.elementsFromPoint(x, y).some((el) => el !== b && !b.contains(el) && !el.closest("[data-back-to-top]") && (el.closest(INTERACTIVE) || isCard(el))),
      );
      // Straight on the element, in this frame: no React render, no fade, so it is
      // never over a control even for a frame.
      b.classList.toggle("is-blocked", hit);
      if (hit) {
        b.tabIndex = -1;
        b.setAttribute("aria-hidden", "true");
      } else {
        b.tabIndex = 0;
        b.removeAttribute("aria-hidden");
      }
    };
    // In the scroll event itself (before that frame paints), at most once a frame.
    const onScroll = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => update(true), 120);
      if (raf) return;
      update(false);
      raf = requestAnimationFrame(() => (raf = 0));
    };
    const io = new IntersectionObserver(([e]) => {
      footerOn = e.isIntersecting;
      onScroll();
    });
    if (footer) io.observe(footer);
    update();
    // With Lenis, the page moves inside Lenis's frame (after that frame's scroll
    // event): probe right then too, so a smooth scroll never shows it over a control.
    const offLenis = onLenisScroll(() => {
      update(false);
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    const onResize = () => {
      cardCache = new WeakMap();
      readRest();
      onScroll();
    };
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      offLenis();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
    };
  }, [shown]);
  const on = shown && !atEnd;

  return (
    <button
      data-capture-hide
      ref={btn}
      type="button"
      data-back-to-top
      data-tone={tone}
      data-tone-group="page"
      suppressHydrationWarning
      aria-label="Back to top"
      title="Back to top"
      tabIndex={on ? 0 : -1}
      aria-hidden={on ? undefined : true}
      onClick={() => {
        scrollToY(0);
        // Keyboard users land at the top of the page, not on a button that has gone.
        document.querySelector<HTMLElement>("#top, main, body")?.focus?.({ preventScroll: true });
      }}
      className={`back-to-top grid place-items-center rounded-full ${on ? "is-shown" : ""}`}
      style={{ transform: `translateY(${-lift}px)` }}
    >
      <KitArrowUp20 aria-hidden />
    </button>
  );
}

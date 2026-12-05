"use client";

import { ArrowUp20Regular } from "@fluentui/react-icons";
import { useEffect, useRef, useState } from "react";
import { scrollToY } from "@/lib/smoothScroll";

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
 * - Smooth scroll (instant with reduced motion, see scrollToY); a real button,
 *   so Tab, Enter and Space work.
 */
export function BackToTop() {
  const [shown, setShown] = useState(false);
  const [lift, setLift] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Shown while a marker one screen down the page is above the viewport's top.
    const mark = document.createElement("div");
    mark.setAttribute("aria-hidden", "true");
    mark.style.cssText = "position:absolute;left:0;top:100svh;width:1px;height:1px;pointer-events:none;";
    document.body.appendChild(mark);
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(mark);
    return () => {
      io.disconnect();
      mark.remove();
    };
  }, []);

  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    let raf = 0;
    let visible = false;
    const update = () => {
      raf = 0;
      const b = btn.current;
      if (!b) return;
      const gap = 16;
      const top = footer.getBoundingClientRect().top;
      // How far the footer's top reaches above the button's resting bottom edge.
      const rest = window.innerHeight - parseFloat(getComputedStyle(b).bottom || "0");
      setLift(Math.max(0, Math.round(rest - top + gap)));
    };
    const onScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) update();
      else setLift(0);
    });
    io.observe(footer);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <button
      ref={btn}
      type="button"
      data-back-to-top
      aria-label="Back to top"
      title="Back to top"
      tabIndex={shown ? 0 : -1}
      aria-hidden={shown ? undefined : true}
      onClick={() => {
        scrollToY(0);
        // Keyboard users land at the top of the page, not on a button that has gone.
        document.querySelector<HTMLElement>("#top, main, body")?.focus?.({ preventScroll: true });
      }}
      className={`back-to-top grid place-items-center rounded-full ${shown ? "is-shown" : ""}`}
      style={{ transform: `translateY(${-lift}px)` }}
    >
      <ArrowUp20Regular aria-hidden />
    </button>
  );
}

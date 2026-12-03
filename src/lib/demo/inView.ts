/**
 * Whether an element is in view, as an IntersectionObserver with a backstop.
 *
 * An observer that starts while the page is in a smooth scroll (an anchor jump
 * on load, scroll restoration after a reload, a Lenis glide) can get a first
 * entry computed from a stale scroll position, and Chrome may not correct it
 * until something scrolls again: the element sits on screen while the
 * observer says it is not. So after the page stops scrolling (150 ms after the
 * last scroll event) and after each entry, the rect is measured once and that
 * wins. That is one layout read per scroll stop, never one per frame.
 *
 * `margin` grows the viewport above and below (a fraction of its height, as
 * a rootMargin would); `ratio` is the share of the element (or of the
 * viewport, for an element taller than that share of it) that must be inside.
 * With ratio 0 any overlap counts. `cb` is called on changes only, starting
 * with the first answer.
 */
export function watchInView(el: Element, { margin = 0, ratio = 0 }: { margin?: number; ratio?: number }, cb: (inView: boolean) => void): () => void {
  let last: boolean | undefined;
  const emit = (on: boolean) => {
    if (on === last) return;
    last = on;
    cb(on);
  };
  const decide = (seenPx: number, height: number, vh: number) => (ratio === 0 ? seenPx > 0 || (seenPx === 0 && height === 0) : seenPx >= Math.min(height, vh) * ratio - 0.5);

  const measure = () => {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const m = vh * margin;
    const seen = r.width > 0 || r.height > 0 ? Math.min(vh + m, r.bottom) - Math.max(-m, r.top) : -1;
    emit(r.right >= 0 && r.left <= window.innerWidth && decide(seen, r.height, vh));
  };

  let timer = 0;
  const later = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(measure, 150);
  };

  const pct = `${Math.round(margin * 100)}%`;
  const io = new IntersectionObserver(
    ([e]) => {
      const vh = e.rootBounds?.height ?? window.innerHeight;
      emit(e.isIntersecting && decide(e.intersectionRect.height, e.boundingClientRect.height, vh));
      later();
    },
    { rootMargin: `${pct} 0px ${pct} 0px`, threshold: ratio === 0 ? [0] : [0, ratio * 0.5, ratio * 0.95, ratio, ratio * 1.05, 1] },
  );
  io.observe(el);
  window.addEventListener("scroll", later, { passive: true });
  window.addEventListener("resize", later, { passive: true });
  later();
  return () => {
    io.disconnect();
    window.clearTimeout(timer);
    window.removeEventListener("scroll", later);
    window.removeEventListener("resize", later);
  };
}

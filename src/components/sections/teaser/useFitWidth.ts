import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Widgets keep their Figma sizes (S 164, M and L 344 wide). On a screen too
 * narrow for one M column plus the desk's padding, the column is zoomed down
 * to fit instead of clipping: the scale is the box's width over what it needs.
 */
export function useFitWidth(need: number): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      // contentRect is the box inside its padding.
      const f = Math.min(1, Math.max(0.6, e.contentRect.width / need));
      setFit((p) => (Math.abs(p - f) < 0.002 ? p : f));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [need]);
  return [ref, fit];
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LiveContext } from "@/lib/state";

/**
 * Turns live readings (clocks, dates) on only while this block is within about
 * a screen of the viewport, so a long catalogue doesn't re-render dozens of
 * off-screen previews every second. A second observer without a margin backs
 * the first up: Chrome can skip a margin observer's update after a long jump
 * (an anchor link, a programmatic scroll), and a block on screen must be live.
 */
export function LiveScope({ children, margin = "100%" }: { children: ReactNode; margin?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ahead = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: `${margin} 0px ${margin} 0px` });
    const here = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    ahead.observe(el);
    here.observe(el);
    return () => {
      ahead.disconnect();
      here.disconnect();
    };
  }, [margin]);
  return (
    <div ref={ref}>
      <LiveContext.Provider value={near || seen}>{children}</LiveContext.Provider>
    </div>
  );
}

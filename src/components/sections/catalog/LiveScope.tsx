"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LiveContext } from "@/lib/state";

/**
 * Turns live readings (clocks, dates) on only while this block is within about
 * a screen of the viewport, so a long catalogue doesn't re-render dozens of
 * off-screen previews every second.
 */
export function LiveScope({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "100% 0px 100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref}>
      <LiveContext.Provider value={live}>{children}</LiveContext.Provider>
    </div>
  );
}

"use client";

import { startTransition, useEffect, useState, type RefObject } from "react";
import { whenIdle } from "@/lib/idle";

/**
 * Mount a heavy stage once its frame comes within `margin` of the viewport:
 * in idle time if the browser has some, or after `maxWait` ms at the latest
 * (a busy page can starve the idle queue). `near` follows the frame so the
 * stage can be hidden again when it's far away; `seen` is whether any of it
 * is on screen (for LiveContext, so clocks inside stop ticking off screen).
 */
export function useLazyMount(ref: RefObject<HTMLElement | null>, margin = "60%", maxWait = 1200): [near: boolean, mounted: boolean, seen: boolean] {
  const [near, setNear] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancel: (() => void) | undefined;
    let timer = 0;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      cancel?.();
      window.clearTimeout(timer);
      startTransition(() => setMounted(true));
    };
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting);
        if (e.isIntersecting && !cancel && !done) {
          cancel = whenIdle(go, 1);
          timer = window.setTimeout(go, maxWait);
        }
      },
      { rootMargin: `${margin} 0px ${margin} 0px` },
    );
    io.observe(el);
    const vis = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    vis.observe(el);
    return () => {
      io.disconnect();
      vis.disconnect();
      cancel?.();
      window.clearTimeout(timer);
    };
  }, [ref, margin, maxWait]);
  return [near, mounted, seen];
}

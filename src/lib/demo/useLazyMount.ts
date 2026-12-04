"use client";

import { startTransition, useEffect, useState, type RefObject } from "react";
import { whenIdle } from "@/lib/idle";
import { watchInView } from "./inView";

/**
 * Mount a heavy stage once its frame comes within `margin` of the viewport:
 * in idle time if the browser has some, or after `maxWait` ms at the latest
 * (a busy page can starve the idle queue), and without waiting for idle time
 * once the frame itself is on screen (arriving by an anchor or a reload
 * mid-page: there is nothing else to look at). Visibility comes from
 * watchInView, which corrects the stale observer entries a smooth scroll can
 * leave behind. `near` follows the frame so the stage can be hidden again
 * when it's far away; `seen` is whether any of it is on screen (for
 * LiveContext, so clocks inside stop ticking off screen).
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
    let soon = 0;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      cancel?.();
      window.clearTimeout(timer);
      window.clearTimeout(soon);
      startTransition(() => setMounted(true));
    };
    const stopNear = watchInView(el, { margin: parseFloat(margin) / 100 || 0 }, (on) => {
      setNear(on);
      if (on && !cancel && !done) {
        cancel = whenIdle(go, 1);
        timer = window.setTimeout(go, maxWait);
      }
    });
    const stopSeen = watchInView(el, {}, (on) => {
      setSeen(on);
      window.clearTimeout(soon);
      if (on && !done) soon = window.setTimeout(go, 60);
    });
    return () => {
      stopNear();
      stopSeen();
      cancel?.();
      window.clearTimeout(timer);
      window.clearTimeout(soon);
    };
  }, [ref, margin, maxWait]);
  return [near, mounted, seen];
}

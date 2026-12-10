"use client";

import { useEffect } from "react";

/**
 * Round 25: once the Docs page's painted header has scrolled under the nav, the nav takes the
 * near-opaque page glass (docs.css), as /thanks does, so its links stay readable over the
 * cards and the blue SmartScreen boxes passing behind it. Over the header it stays clear.
 */
export function PastHeader() {
  useEffect(() => {
    const root = document.documentElement;
    const head = document.querySelector<HTMLElement>(".doc-head");
    if (!head) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) delete root.dataset.docPast;
      else root.dataset.docPast = "";
    }, { rootMargin: "-76px 0px 0px 0px" });
    io.observe(head);
    return () => {
      io.disconnect();
      delete root.dataset.docPast;
    };
  }, []);
  return null;
}

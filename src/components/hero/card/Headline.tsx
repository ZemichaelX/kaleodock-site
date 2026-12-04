"use client";

import { useEffect, useState } from "react";

/** Set once the first headline has mounted, so a remount never plays the reveal again. */
let played = false;

/**
 * "Windows finally feels like yours." in two lines that rise into place once,
 * staggered, on load. Pure CSS (globals.css, "Round 9 (hero card)"), so it runs
 * from the server HTML before any script; the text is in the DOM throughout.
 * Reduced motion: no animation, just the text. The hero re-mounts its desktop
 * when the layout settles after hydration (phone vs desktop); the remounted
 * headline is already in place instead of starting over.
 */
export function Headline({ className = "" }: { className?: string }) {
  const [reveal] = useState(() => !played);
  useEffect(() => {
    played = true;
  }, []);
  return (
    <h1 className={`${reveal ? "hc-reveal" : ""} ${className}`}>
      <span className="hc-line">Windows finally</span>{" "}
      <span className="hc-line">feels like yours.</span>
    </h1>
  );
}

"use client";

import { PresenceContext } from "framer-motion";
import { useContext, type CSSProperties } from "react";

/*
 * Fluent UI System Icons (MIT, Microsoft), split into their parts so the
 * parts can move on their own. Each part is the first sub-path of the Fluent
 * glyph named beside it, drawn on the same 20px grid, so at rest these look
 * exactly like the Fluent icons they replace.
 */

const WIFI = {
  // Wifi4 (dot), Wifi3, Wifi2 and Wifi1 add one arc each, from the dot out.
  filled: [
    "M10.92 13.88a1.24 1.24 0 1 1-1.76 1.76 1.24 1.24 0 0 1 1.76-1.76",
    "M12.95 11.84q.56.55.87 1.28a.75.75 0 0 1-1.37.6q-.2-.47-.56-.82a2.63 2.63 0 0 0-4.26.81.75.75 0 1 1-1.38-.6q.32-.71.86-1.27a4.13 4.13 0 0 1 5.84 0",
    "M14.59 9.45c.47.47.88 1.05 1.2 1.65a.75.75 0 0 1-1.34.69 4.94 4.94 0 0 0-8.82-.02.75.75 0 1 1-1.34-.67q.45-.91 1.19-1.65a6.44 6.44 0 0 1 9.11 0",
    "M16.73 7.56q.6.62 1.11 1.35a.75.75 0 0 1-1.23.85q-.43-.62-.94-1.14a7.97 7.97 0 0 0-12.2 1.14.75.75 0 1 1-1.23-.86q.51-.75 1.1-1.34c3.7-3.7 9.7-3.7 13.39 0",
  ],
  regular: [
    "M10.96 13.79a1.3 1.3 0 1 1-1.83 1.83 1.3 1.3 0 0 1 1.83-1.83",
    "M12.89 11.85q.53.55.85 1.26a.5.5 0 1 1-.92.4 3.03 3.03 0 0 0-5.56-.01.5.5 0 0 1-.92-.4q.3-.72.84-1.25a4.03 4.03 0 0 1 5.7 0",
    "M14.6 9.36q.71.72 1.2 1.65a.5.5 0 1 1-.9.46q-.4-.8-1.01-1.4a5.45 5.45 0 0 0-8.72 1.38.5.5 0 0 1-.89-.45q.45-.9 1.2-1.64a6.45 6.45 0 0 1 9.12 0",
    "M16.83 7.38q.62.63 1.14 1.37a.5.5 0 0 1-.83.57 8.61 8.61 0 0 0-14.2 0 .5.5 0 0 1-.82-.58 9.61 9.61 0 0 1 14.71-1.36",
  ],
} as const;

const SAVER = {
  // BatterySaver20Filled / Regular: the leaf, then the battery.
  leaf: "M4.18 4.27c.23-.36.78-.37.99.02C6.38 6.53 7 8.33 7 9.56c0 1.24-.58 2.28-1.14 2.77l-.15.1-.09.05a.35.35 0 0 1-.5-.39l.03-.07q.7-1.79.68-3.5a.6.6 0 0 0-.59-.58.6.6 0 0 0-.57.56v.02q.01.43-.04.88l-.05.37-.04.19-.05.26-.08.32-.03.12q-.2.72-.53 1.44A5.6 5.6 0 0 1 .8 14.96a.6.6 0 0 1-.77-.32.6.6 0 0 1 .32-.77 5 5 0 0 0 1.8-1.28C.88 12.2.13 11.3.03 10.03-.1 8.6.43 7.64 1.78 6.56l.65-.5.29-.23a7 7 0 0 0 1.46-1.56",
  filled: "M16 5a3 3 0 0 1 3 3 1 1 0 0 1 1 1v2a1 1 0 0 1-1 1v.15A3 3 0 0 1 16 15H4c-.18 0-.5-.12-.5-.5s.3-.5.5-.5h.04C5.32 14 8 13.01 8 9.72c0-1.02-.45-2.68-.96-3.92a.58.58 0 0 1 .47-.8H16",
  regular: "M16 5a3 3 0 0 1 3 3h1v4h-1a3 3 0 0 1-3 3H4a.5.5 0 0 1 0-1h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H7.5a.5.5 0 0 1 0-1z",
} as const;

type GlyphProps = {
  /** Shown (bars filled, leaf grown) or hidden. */
  on: boolean;
  variant?: "filled" | "regular";
  size?: number;
  /** Animate in when first mounted (inside IconSwap); otherwise mount at rest. */
  appear?: boolean;
  /** Seconds before the sequence starts. */
  delay?: number;
  className?: string;
};

const svgProps = (size: number, className: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 20 20",
  fill: "currentColor",
  "aria-hidden": true,
  className: `block shrink-0 overflow-visible ${className}`,
});

/**
 * Whether a glyph with `appear` should play its entry: not on the first
 * render of an AnimatePresence with initial={false} (the page loading), only
 * when it really comes in later.
 */
function useAppear(appear: boolean) {
  const presence = useContext(PresenceContext);
  return appear && presence?.initial !== false;
}

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/**
 * Wi-Fi whose bars fill one by one, from the dot out, 50ms apart, when `on`
 * turns true; they empty outside-in, faster, when it turns false. CSS
 * transitions on each bar (opacity and scale), so nothing runs in JS.
 */
export function WifiGlyph({ on, variant = "filled", size = 20, appear = false, delay = 0, className = "" }: GlyphProps) {
  const play = useAppear(appear);
  return (
    <svg
      {...svgProps(size, `mo-wifi ${className}`)}
      data-on={on ? "" : undefined}
      data-appear={play ? "" : undefined}
      style={vars({ "--mo-d": `${Math.round(delay * 1000)}ms` })}
    >
      {WIFI[variant].map((d, i) => (
        <path key={d} d={d} style={vars({ "--i": i })} />
      ))}
    </svg>
  );
}

/**
 * Battery saver whose leaf grows in from its stem when `on` turns true (the
 * battery itself stays put; fade the whole glyph with IconSwap if it comes
 * and goes). CSS transition on the leaf: scale, a small turn and opacity.
 */
export function BatterySaverGlyph({ on, variant = "filled", size = 20, appear = false, delay = 0, className = "" }: GlyphProps) {
  const play = useAppear(appear);
  return (
    <svg
      {...svgProps(size, `mo-saver ${className}`)}
      data-on={on ? "" : undefined}
      data-appear={play ? "" : undefined}
      style={vars({ "--mo-d": `${Math.round(delay * 1000)}ms` })}
    >
      <path d={SAVER[variant]} />
      <path className="mo-leaf" d={SAVER.leaf} />
    </svg>
  );
}

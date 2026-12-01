"use client";

import { animate } from "framer-motion";
import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";

/**
 * The Fan: five glass bars fanned from one pin, one bar per Scene.
 * Built from the construction in docs/brand.md (viewBox 0 0 100 100, pin at
 * 22.5, 77.5, bars 70 x 15 with radius 7.5), so each bar can animate.
 *
 * Bar order, flat to upright, is fixed: Focus, Stream, Night, Chill, Game.
 */

export type FanVariant = "dark" | "light" | "ink" | "paper";
/** The background the mark sits on. Picks the variant for you. */
export type FanTone = "light" | "dark";

const PIN = { x: 22.5, y: 77.5 };
const BARS = [
  { scene: "focus", angle: 0, c: "#1F7A6B", hi: "#5FC9B5" },
  { scene: "stream", angle: -22.5, c: "#9CC72F", hi: "#E2FA9A" },
  { scene: "night", angle: -45, c: "#F2B45A", hi: "#FFD99A" },
  { scene: "chill", angle: -67.5, c: "#D8542F", hi: "#F29A7C" },
  { scene: "game", angle: -90, c: "#FF5A36", hi: "#FF9B82" },
] as const;

const PAPER = "#F3F1EC";
const INK = "#101217";

/** Colour on its own background; one colour (ink or paper) below 24px. */
export function fanVariant(tone: FanTone, size: number): FanVariant {
  if (size < 24) return tone === "light" ? "ink" : "paper";
  return tone === "light" ? "light" : "dark";
}

/* The open-on-load plays once per page load, wherever the nav mark first mounts. */
let introPlayed = false;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const rot = (a: number) => `rotate(${a} ${PIN.x} ${PIN.y})`;

export function FanMark({
  size = 24,
  tone = "light",
  variant,
  intro = false,
  className = "",
  style,
  title,
}: {
  size?: number;
  tone?: FanTone;
  /** Force a variant. Otherwise picked from tone and size. */
  variant?: FanVariant;
  /** The nav mark opens once on page load. */
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Accessible name; leave out when text next to it already says "Kaleo Dock". */
  title?: string;
}) {
  const v = variant ?? fanVariant(tone, size);
  const id = useId().replace(/:/g, "");
  const svg = useRef<SVGSVGElement>(null);
  const bars = useRef<(SVGGElement | null)[]>([]);
  // Server HTML (and no-JS) always shows the open logo. The intro flattens the
  // bars before the first paint, then opens them.
  useLayoutEffect(() => {
    const els = bars.current;
    if (reducedMotion()) {
      els.forEach((el, i) => el?.setAttribute("transform", rot(BARS[i].angle)));
      return;
    }
    const stops: (() => void)[] = [];
    const swing = (from: number[], to: number[], baseDelay = 0) => {
      stops.splice(0).forEach((s) => s());
      // Stagger 40ms from the top bar down.
      els.forEach((el, i) => {
        if (!el) return;
        const order = BARS.length - 1 - i;
        const a = animate(from[i], to[i], {
          type: "spring",
          stiffness: 260,
          damping: 18,
          delay: baseDelay + order * 0.04,
          onUpdate: (x) => el.setAttribute("transform", rot(x)),
        });
        stops.push(() => a.stop());
      });
    };
    if (intro && !introPlayed) {
      introPlayed = true;
      els.forEach((el) => el?.setAttribute("transform", rot(0)));
      swing(
        BARS.map(() => 0),
        BARS.map((b) => b.angle),
        0.15,
      );
    }
    // Hover: close about 30% and open again. Listens on the link or button around it.
    const host = svg.current?.closest("a, button") ?? svg.current;
    let busy = false;
    const onEnter = () => {
      if (busy) return;
      busy = true;
      const open = BARS.map((b) => b.angle);
      const shut = BARS.map((b) => b.angle * 0.7);
      els.forEach((el, i) => {
        if (!el) return;
        const order = BARS.length - 1 - i;
        const a = animate(open[i], shut[i], {
          duration: 0.14,
          ease: [0.4, 0, 1, 1],
          delay: order * 0.02,
          onUpdate: (x) => el.setAttribute("transform", rot(x)),
          onComplete: () => {
            const b = animate(shut[i], open[i], {
              type: "spring",
              stiffness: 260,
              damping: 18,
              onUpdate: (x) => el.setAttribute("transform", rot(x)),
              onComplete: () => {
                if (i === 0) busy = false;
              },
            });
            stops.push(() => b.stop());
          },
        });
        stops.push(() => a.stop());
      });
    };
    host?.addEventListener("pointerenter", onEnter);
    return () => {
      host?.removeEventListener("pointerenter", onEnter);
      stops.forEach((s) => s());
    };
    // Mount-only: the intro and the hover listener are set up once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mono = v === "ink" || v === "paper";
  const fill = v === "ink" ? INK : PAPER;
  const edge = v === "ink" ? "#E8E5DE" : INK;
  const pinFill = v === "ink" ? "#E8E5DE" : v === "paper" ? INK : v === "light" ? INK : PAPER;

  return (
    <svg
      ref={svg}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 overflow-visible ${className}`}
      style={style}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {!mono && (
        <defs>
          {BARS.map((b) => (
            <linearGradient key={b.scene} id={`${id}-${b.scene}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={b.c} stopOpacity={v === "dark" ? 0.55 : 0.8} />
              <stop offset=".55" stopColor={b.c} />
              <stop offset="1" stopColor={b.hi} />
            </linearGradient>
          ))}
          <linearGradient id={`${id}-hl`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={PAPER} stopOpacity=".45" />
            <stop offset=".5" stopColor={PAPER} stopOpacity="0" />
          </linearGradient>
        </defs>
      )}
      <g style={{ isolation: "isolate" }}>
        {BARS.map((b, i) => (
          <g
            key={b.scene}
            data-scene={b.scene}
            ref={(el) => {
              bars.current[i] = el;
            }}
            transform={rot(b.angle)}
          >
            {mono ? (
              <rect x="15" y="70" width="70" height="15" rx="7.5" fill={fill} stroke={edge} strokeWidth="2" />
            ) : (
              <>
                <rect
                  x="15"
                  y="70"
                  width="70"
                  height="15"
                  rx="7.5"
                  fill={`url(#${id}-${b.scene})`}
                  style={v === "dark" ? { mixBlendMode: "screen" } : undefined}
                  fillOpacity={v === "dark" ? 0.92 : 1}
                />
                <rect x="15" y="70" width="70" height="15" rx="7.5" fill={`url(#${id}-hl)`} />
                <rect
                  x="15"
                  y="70"
                  width="70"
                  height="15"
                  rx="7.5"
                  fill="none"
                  stroke={v === "dark" ? PAPER : INK}
                  strokeOpacity={v === "dark" ? 0.3 : 0.12}
                  strokeWidth=".7"
                />
              </>
            )}
          </g>
        ))}
      </g>
      <circle cx={PIN.x} cy={PIN.y} r="3.4" fill={pinFill} />
    </svg>
  );
}

/**
 * Mark + "Kaleo Dock" in Funnel Display: Kaleo 600, Dock 400 at 62%,
 * letter-spacing -0.03em. The mark is 1.5x the cap height (Funnel Display's
 * caps are about 0.7em), and the gap is 0.3x the mark.
 */
export function FanLockup({
  fontSize = 18,
  tone = "light",
  intro = false,
  className = "",
}: {
  fontSize?: number;
  tone?: FanTone;
  intro?: boolean;
  className?: string;
}) {
  const mark = Math.round(fontSize * 0.7 * 1.5);
  return (
    <span className={`inline-flex items-center whitespace-nowrap font-display leading-none ${className}`} style={{ fontSize, gap: Math.round(mark * 0.3) }}>
      <FanMark size={mark} tone={tone} intro={intro} />
      <span className="tracking-[-0.03em]" style={{ color: tone === "light" ? INK : PAPER }}>
        <span className="font-semibold">Kaleo</span> <span className="font-normal opacity-[0.62]">Dock</span>
      </span>
    </span>
  );
}

/** The mark in its dark tile: the app icon (desktop shortcut, favicon). */
export function FanAppIcon({ size = 36, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }} aria-hidden>
      <svg width={size} height={size} viewBox="0 0 100 100" className="absolute inset-0">
        <defs>
          <radialGradient id={`${id}-tile`} cx=".3" cy="0" r="1.2">
            <stop offset="0" stopColor="#2A2E3A" />
            <stop offset=".5" stopColor="#16181F" />
            <stop offset="1" stopColor="#0E1015" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" rx="22.5" fill={`url(#${id}-tile)`} />
        <rect x=".5" y=".5" width="99" height="99" rx="22" fill="none" stroke={PAPER} strokeOpacity=".12" />
      </svg>
      <FanMark size={size * 0.82} variant="dark" className="absolute" style={{ left: size * 0.09, top: size * 0.09 }} />
    </span>
  );
}

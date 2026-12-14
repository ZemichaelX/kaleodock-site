"use client";

import { animate } from "framer-motion";
import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";
import { FAN_INK, FAN_PAPER } from "./fanColors";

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
/**
 * Round 25 (tone contract, docs/tone.md): "surface" takes the colours from the tone of the
 * surface the lockup sits on (src/app/tone.css, .fan-toned), so it changes with that surface
 * and never needs its tone in JS.
 */
export type FanToneOrSurface = FanTone | "surface";

const PIN = { x: 22.5, y: 77.5 };
const BARS = [
  { scene: "focus", angle: 0, c: "#1F7A6B", hi: "#5FC9B5" },
  { scene: "stream", angle: -22.5, c: "#9CC72F", hi: "#E2FA9A" },
  { scene: "night", angle: -45, c: "#F2B45A", hi: "#FFD99A" },
  { scene: "chill", angle: -67.5, c: "#D8542F", hi: "#F29A7C" },
  { scene: "game", angle: -90, c: "#FF5A36", hi: "#FF9B82" },
] as const;

const PAPER = FAN_PAPER;
const INK = FAN_INK;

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
  // The open fan is the default render (server HTML, no JS, hidden tabs). The
  // intro is a CSS animation that starts only once the mark is on screen and
  // the tab is visible, so it never depends on requestAnimationFrame to reach
  // the open state: when the animation ends (or never runs) the bars sit at
  // their open angles from the transform attribute.
  useLayoutEffect(() => {
    const els = bars.current;
    const el = svg.current;
    let introCleanup = () => {};
    if (intro && !introPlayed && el && !reducedMotion()) {
      const onScreen = () => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
      };
      const visible = () => document.visibilityState === "visible";
      let io: IntersectionObserver | null = null;
      const play = () => {
        if (introPlayed) return stop();
        introPlayed = true;
        el.classList.add("fan-intro");
        stop();
      };
      const onVis = () => {
        if (visible() && onScreen()) play();
      };
      const stop = () => {
        io?.disconnect();
        document.removeEventListener("visibilitychange", onVis);
      };
      if (visible() && onScreen()) play();
      else {
        io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting) && visible()) play();
        });
        io.observe(el);
        document.addEventListener("visibilitychange", onVis);
      }
      introCleanup = stop;
    }
    const stops: (() => void)[] = [];
    // Hover: close about 30% and open again. Listens on the link or button around it.
    const host = svg.current?.closest("a, button") ?? svg.current;
    let busy = false;
    const settle = () => els.forEach((b, i) => b?.setAttribute("transform", rot(BARS[i].angle)));
    let safety = 0;
    const onEnter = () => {
      if (busy) return;
      busy = true;
      // If frames stall mid-hover, the bars still end up open.
      window.clearTimeout(safety);
      safety = window.setTimeout(() => {
        stops.splice(0).forEach((s) => s());
        settle();
        busy = false;
      }, 1200);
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
      window.clearTimeout(safety);
      introCleanup();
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
              <stop className="fan-stop0" offset="0" stopColor={b.c} stopOpacity={v === "dark" ? 0.55 : 0.8} />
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
            style={{ "--a": `${b.angle}deg`, "--o": BARS.length - 1 - i } as CSSProperties}
          >
            {mono ? (
              <rect x="15" y="70" width="70" height="15" rx="7.5" fill={fill} stroke={edge} strokeWidth="2" />
            ) : (
              <>
                <rect
                  className="fan-body"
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
                  className="fan-edge"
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
      <circle className="fan-pin" cx={PIN.x} cy={PIN.y} r="3.4" fill={pinFill} />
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
  markSize,
  gap,
  plain = false,
}: {
  fontSize?: number;
  tone?: FanToneOrSurface;
  intro?: boolean;
  className?: string;
  /** Round 14 (Figma site nav): a 24px colour mark beside Display S text. */
  markSize?: number;
  gap?: number;
  /** Both words in one weight and colour (Figma "Logo/Kaleo Dock"). */
  plain?: boolean;
}) {
  const mark = markSize ?? Math.round(fontSize * 0.7 * 1.5);
  const surface = tone === "surface";
  // On its surface's tone the mark is drawn as the light variant; tone.css restyles it on a dark one.
  const word = surface ? undefined : { color: tone === "light" ? INK : PAPER };
  return (
    <span className={`inline-flex items-center whitespace-nowrap font-display leading-none ${surface ? "fan-toned" : ""} ${className}`} style={{ fontSize, gap: gap ?? Math.round(mark * 0.3) }}>
      <FanMark size={mark} tone={surface ? "light" : tone} intro={intro} />
      {plain ? (
        <span className="fan-word font-semibold tracking-[-0.01em]" style={word}>
          Kaleo Dock
        </span>
      ) : (
        <span className="fan-word tracking-[-0.03em]" style={word}>
          <span className="font-semibold">Kaleo</span> <span className="font-normal opacity-[0.62]">Dock</span>
        </span>
      )}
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

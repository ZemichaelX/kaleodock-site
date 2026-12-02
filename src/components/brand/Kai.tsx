"use client";

import { motion, useAnimationControls, useInView } from "framer-motion";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/state";

/**
 * Kai: the Island come to life, a glass capsule with eyes. A character, never
 * a logo (docs/brand.md). Built from public/brand/kai-*.svg: shadow, body and
 * face. Always stands on a surface with his shadow; one per viewport.
 */

export type KaiMood = "focus" | "game" | "stream" | "chill" | "night" | "code" | "create";
/** Extra behaviour on top of the mood's face. */
export type KaiAct = "idle" | "looking" | "cheering";

const BODY: Record<KaiMood, [string, string]> = {
  focus: ["#7FD8C6", "#1F7A6B"],
  game: ["#FFB3A0", "#FF5A36"],
  stream: ["#E6FBA8", "#9CC72F"],
  chill: ["#F5B39A", "#D8542F"],
  night: ["#FFE2B0", "#F2B45A"],
  code: ["#CFC8FF", "#8B7CF6"],
  create: ["#FFC2D8", "#E8558B"],
};

const CAPSULE = "M35,30 H65 A21,21 0 0 1 65,72 H35 A21,21 0 0 1 35,30Z";
const RIM = "M35,30.6 H65 A20.4,20.4 0 0 1 65,71.4 H35 A20.4,20.4 0 0 1 35,30.6Z";
const EYE = "#14161D";
const PAPER = "#F3F1EC";

function OpenEyes({ blink }: { blink: boolean }) {
  return (
    <g style={{ transformOrigin: "50px 50.5px", transform: blink ? "scaleY(0.12)" : undefined, transition: "transform 60ms" }}>
      <rect x="37.5" y="44" width="7" height="13" rx="3.5" fill={EYE} />
      <rect x="55.5" y="44" width="7" height="13" rx="3.5" fill={EYE} />
      <circle cx="39.8" cy="47" r="1.6" fill={PAPER} />
      <circle cx="57.8" cy="47" r="1.6" fill={PAPER} />
    </g>
  );
}

function Face({ mood, blink }: { mood: KaiMood; blink: boolean }): ReactNode {
  switch (mood) {
    case "focus":
      return <OpenEyes blink={blink} />;
    case "stream":
      return (
        <>
          <OpenEyes blink={blink} />
          <circle cx="73" cy="36" r="3.4" fill="#FF5A36" stroke={PAPER} strokeWidth="1.2" />
        </>
      );
    case "game":
      return (
        <>
          <path d="M37,46 L45,50.5 L37,55" fill="none" stroke={EYE} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M63,46 L55,50.5 L63,55" fill="none" stroke={EYE} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "chill":
      return (
        <>
          <path d="M36,53 Q41,45.5 46,53" fill="none" stroke={EYE} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M54,53 Q59,45.5 64,53" fill="none" stroke={EYE} strokeWidth="3.2" strokeLinecap="round" />
        </>
      );
    case "code":
      // Concentrating: open eyes, glancing at the screen, a little cursor.
      return (
        <>
          <g transform="translate(2 1)">
            <OpenEyes blink={blink} />
          </g>
          <rect x="72" y="31" width="2.2" height="9" rx="1" fill={PAPER} opacity=".85" />
        </>
      );
    case "create":
      // Delighted: happy eyes and a small spark.
      return (
        <>
          <path d="M36,53 Q41,45.5 46,53" fill="none" stroke={EYE} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M54,53 Q59,45.5 64,53" fill="none" stroke={EYE} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M73,27 l1.4,3.6 l3.6,1.4 l-3.6,1.4 l-1.4,3.6 l-1.4,-3.6 l-3.6,-1.4 l3.6,-1.4z" fill={PAPER} opacity=".9" />
        </>
      );
    case "night":
      return (
        <>
          <path d="M36,50 Q41,55 46,50" fill="none" stroke={EYE} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M54,50 Q59,55 64,50" fill="none" stroke={EYE} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M70,28 h5 l-5,6 h5" fill="none" stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity=".8" />
        </>
      );
  }
}

/** Only open eyes blink. */
const BLINKS: Record<KaiMood, boolean> = { focus: true, stream: true, game: false, chill: false, night: false, code: true, create: false };

/**
 * `size` is Kai's rendered width. The box is cropped tight around him and his
 * shadow; the shadow's centre sits `KAI_FOOT` of the height from the bottom,
 * so place him with that much overlap on the surface he stands on.
 */
export const KAI_BOX = { x: 20, y: 22, w: 60, h: 64 };
export const KAI_FOOT = (KAI_BOX.y + KAI_BOX.h - 82) / KAI_BOX.h;

export function Kai({ mood, act = "idle", size = 72, className = "" }: { mood: KaiMood; act?: KaiAct; size?: number; className?: string }) {
  const reduced = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const [shown, setShown] = useState(mood);
  const body = useAnimationControls();
  const prev = useRef(mood);
  // Loops (bob, blink, looking around) run only while Kai is on screen.
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(svgRef, { margin: "80px" });
  const idle = !reduced && inView;

  // Scene change: squash, swap face and colour, stretch back (0.35s).
  useEffect(() => {
    if (mood === prev.current) return;
    prev.current = mood;
    if (reduced) return;
    let live = true;
    (async () => {
      await body.start({ scaleY: 0.78, scaleX: 1.12, transition: { duration: 0.12, ease: [0.4, 0, 1, 1] } });
      if (!live) return;
      setShown(mood);
      await body.start({ scaleY: [0.78, 1.08, 1], scaleX: [1.12, 0.96, 1], transition: { duration: 0.23, ease: [0.2, 0.8, 0.2, 1] } });
    })();
    return () => {
      live = false;
    };
  }, [mood, reduced, body]);

  // Blink every 4 to 6 seconds.
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!idle || !BLINKS[shown]) return;
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 130);
        loop();
      }, 4000 + Math.random() * 2000);
    };
    loop();
    return () => window.clearTimeout(t);
  }, [idle, shown]);

  // Reduced motion: no squash, the new mood shows at once.
  const face = reduced ? mood : shown;
  const [top, bottom] = BODY[face];
  const cheering = act === "cheering" && idle;
  // Idle: breathe and bob 2.5px every 3.2s; cheering hops instead.
  const lift = !idle ? { y: 0, scaleY: 1 } : cheering ? { y: [0, -9, 0, 0], scaleY: [1, 1.04, 0.94, 1] } : { y: [0, -2.5, 0], scaleY: [1, 1.015, 1] };
  const liftT = !idle ? { duration: reduced ? 0 : 0.3 } : cheering ? { duration: 0.9, repeat: Infinity, repeatDelay: 0.5, ease: "easeOut" as const } : { duration: 3.2, repeat: Infinity, ease: "easeInOut" as const };
  const shadow = !idle ? { scaleX: 1, opacity: 1 } : cheering ? { scaleX: [1, 0.7, 1, 1], opacity: [1, 0.55, 1, 1] } : { scaleX: [1, 0.9, 1], opacity: [1, 0.8, 1] };
  // Looking around: the face slides left, right, then back.
  const look = act === "looking" && idle ? { x: [0, -5, -5, 5, 5, 0], transition: { duration: 4.2, repeat: Infinity, times: [0, 0.12, 0.38, 0.5, 0.78, 0.9] } } : undefined;

  return (
    <svg
      ref={svgRef}
      width={size}
      height={(size * KAI_BOX.h) / KAI_BOX.w}
      viewBox={`${KAI_BOX.x} ${KAI_BOX.y} ${KAI_BOX.w} ${KAI_BOX.h}`}
      role="img"
      aria-label="Kai"
      className={`overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <radialGradient id={`${id}-g`} cx=".5" cy="1" r=".7">
          <stop offset="0" stopColor={PAPER} stopOpacity=".45" />
          <stop offset="1" stopColor={PAPER} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-s`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor={PAPER} stopOpacity=".95" />
          <stop offset="1" stopColor={PAPER} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-blur`} x="-20%" y="-200%" width="140%" height="500%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <clipPath id={`${id}-c`}>
          <path d={CAPSULE} />
        </clipPath>
      </defs>
      {/* Shadow: near-black on light surfaces; on dark ones the Scene accent at
          about 30%, blurred, so it still reads. CSS picks one by page tone. */}
      <motion.g style={{ originX: 0.5, originY: 0.5 }} animate={shadow} transition={liftT}>
        <ellipse className="kai-shadow-light" cx="50" cy="82" rx="24" ry="3.4" fill="#05060A" opacity={0.45} />
        <ellipse className="kai-shadow-dark" cx="50" cy="82" rx="25" ry="4" fill="var(--accent, #1F7A6B)" opacity={0.3} filter={`url(#${id}-blur)`} />
      </motion.g>
      <motion.g style={{ originX: 0.5, originY: 1 }} animate={lift} transition={liftT}>
        <motion.g style={{ originX: 0.5, originY: 1 }} animate={body} initial={false}>
          <path d={CAPSULE} fill={`url(#${id}-b)`} />
          <g clipPath={`url(#${id}-c)`}>
            <rect x="0" y="40" width="100" height="40" fill={`url(#${id}-g)`} />
            <ellipse cx="34" cy="35" rx="13" ry="5" fill={`url(#${id}-s)`} transform="rotate(-8 34 35)" />
          </g>
          <path d={RIM} fill="none" stroke={PAPER} strokeOpacity=".6" strokeWidth="1" />
          <motion.g animate={look}>
            <Face mood={face} blink={blink} />
          </motion.g>
        </motion.g>
      </motion.g>
    </svg>
  );
}

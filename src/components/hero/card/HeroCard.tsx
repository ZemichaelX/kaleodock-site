"use client";

import { KitCash16 } from "@/components/icons/kitset/KitCash16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitRotateLeft16 } from "@/components/icons/kitset/KitRotateLeft16";
import { motion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TrialActions } from "@/components/TrialActions";
import { LaunchSignup } from "@/components/LaunchSignup";
import { TRIAL_CHIP } from "@/lib/pricing";
import { engine } from "@/lib/glass/engine";
import { useLaunched, useSignupOpen } from "@/lib/useLaunched";
import { SCENE_COUNT_WORD } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { Headline } from "./Headline";

/** How the column leaves while the hero settles into its frame: toward the Island, small and faded. */
const AWAY = { opacity: 0, scale: 0.4 };
const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The plain facts (docs/decisions.md), as Site pills (Figma 239:14975, Style Glass). Round 24: the
 * payment, the refund and Windows. After launch the refund sits under Buy (the Refund note), so
 * its pill goes. Round 31 (owner): the 7-day free trial last, before and after launch.
 */
const PILLS = [
  { Icon: KitCash16, text: "One payment, lifetime", short: "One payment" },
  { Icon: KitRotateLeft16, text: "14-day refund", prelaunch: true },
  { Icon: KitMonitor16, text: "Windows 10 and 11" },
  { Icon: KitCheckCircle16, text: TRIAL_CHIP },
];

/**
 * The hero's left column (round 14, Figma 122:38 / 127:1080): the headline and
 * lead straight on the wallpaper, the launch email in a clear glass card (or, after launch,
 * the Trial actions on the wallpaper, Figma 687:62648), and the plain facts as pills.
 * While the hero frames itself on scroll, or in edit mode, it shrinks away
 * toward the Island (`origin`, in px from its own top left) and its card leaves
 * the glass engine once it is gone.
 */
export function HeroCard({
  shown,
  origin,
  onSize,
}: {
  shown: boolean;
  narrow?: boolean;
  origin: { x: number; y: number };
  onSize?: (w: number, h: number) => void;
}) {
  const { reduced } = useScene();
  const LAUNCHED = useLaunched();
  const signupOpen = useSignupOpen();
  const card = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  // In the glass engine while it shows, and until its exit has finished.
  const [live, setLive] = useState(shown);
  if (shown && !live) setLive(true);

  // Round 31: the card is glass only while it is the card. Before this, a preview's ?checkout=1
  // turned the hero launched after hydration and React kept the card's <div> for the button
  // row (same type, same place): the engine went on drawing a flat pane behind the row. The
  // branches now have their own keys, and the registration follows which one shows.
  const isCard = !LAUNCHED && signupOpen;
  useEffect(() => {
    const el = card.current;
    if (!el || !live || !isCard) return;
    // Clear glass under dark text: a light tint (Figma glass/clear, 26%), none of the
    // engine's wallpaper veil; it fades with the column as it leaves for the Island.
    // Round 15: the Glass Clear fill (the engine's recipe tint) and the CSS drop shadow.
    return engine.register(el, "desktop", { shadow: 0, lightVeil: 0, fade: wrap.current });
  }, [live, isCard]);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el || !onSize) return;
    const report = () => onSize(el.offsetWidth, el.offsetHeight);
    const ro = new ResizeObserver(report);
    ro.observe(el);
    report();
    return () => ro.disconnect();
  }, [onSize]);

  return (
    <motion.div
      ref={wrap}
      className="hero-card-wrap hero-intro flex flex-col items-start gap-5 md:gap-7"
      initial={false}
      animate={shown ? { opacity: 1, scale: 1 } : AWAY}
      transition={reduced ? { duration: 0 } : { duration: shown ? 0.5 : 0.36, ease: EASE }}
      style={{ transformOrigin: `${Math.round(origin.x)}px ${Math.round(origin.y)}px`, pointerEvents: shown ? "auto" : "none" }}
      inert={!shown}
      onUpdate={() => engine.kick(120)}
      onAnimationComplete={() => {
        if (!shown) setLive(false);
      }}
    >
      <div className="hi-text flex flex-col gap-4 md:gap-7">
        <Headline className="t-hero hi-title max-w-[7.7em] text-[var(--ink)]" />
        <p className="hc-sub t-body max-w-[520px] md:text-[19px] md:leading-[28px] md:tracking-[-0.005em]">
          A dock, a live Island and {SCENE_COUNT_WORD} Scenes for Windows 10 and 11. Pick a mood and the whole desk follows.
        </p>
      </div>

      {LAUNCHED ? (
        // Round 31: Download free and Buy, straight on the wallpaper like the pills (no glass).
        <TrialActions key="trial" layout="auto" className="hi-refund" />
      ) : (
        signupOpen && (
          // Until launch: the launch email (round 13) in a clear glass card, with the price line.
          <div key="signup" ref={card} className={`glass hi-card w-full max-w-[480px] ${reduced ? "" : "island-intro"}`} style={{ borderRadius: 22 }}>
            <LaunchSignup source="hero" surface="glass" priceLine className="hi-signup max-w-none" />
          </div>
        )
      )}

      <ul className="flex flex-wrap gap-2" aria-label="In short">
        {PILLS.filter((p) => !(LAUNCHED && p.prelaunch)).map(({ Icon, text, short }) => (
          <li key={text} className="site-pill t-label inline-flex h-7 items-center gap-1.5 rounded-full pl-2.5 pr-3">
            <Icon className="shrink-0" aria-hidden />
            {short ? (
              <>
                <span className="md:hidden">{short}</span>
                <span className="max-md:hidden">{text}</span>
              </>
            ) : (
              text
            )}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

"use client";

import { motion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BuyButton, TrialButton } from "@/components/BuyButton";
import { PriceChip } from "@/components/PriceChip";
import { engine } from "@/lib/glass/engine";
import { SCENE_COUNT_WORD } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { Headline } from "./Headline";
import { LaunchSignup } from "@/components/LaunchSignup";
import { LAUNCHED } from "@/lib/launch";
import { TrustRow } from "./TrustRow";
import { useCardTilt } from "./useCardTilt";


/** How the card leaves while the hero settles into its frame: toward the Island, small and faded. */
const AWAY = { opacity: 0, scale: 0.4 };
const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The hero's one card: a slab of clear glass on the desktop with the headline,
 * one sub line, the two CTAs and one quiet trust line. Its edge refracts the
 * Scene's light (hc-rim), it carries a soft veil for the text (hc-body), and it
 * leans a little toward the cursor (useCardTilt: mouse and pen only, from md up,
 * never with reduced motion). While the hero frames itself on scroll, or in edit
 * mode, it shrinks away toward the Island (`origin`, in px from its own top
 * left) and leaves the glass engine once it is gone.
 */
export function HeroCard({
  shown,
  narrow,
  origin,
  onSize,
}: {
  shown: boolean;
  narrow: boolean;
  origin: { x: number; y: number };
  onSize?: (w: number, h: number) => void;
}) {
  const { scene, reduced, demo } = useScene();
  const glass = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  // In the glass engine while it shows, and until its exit has finished.
  const [live, setLive] = useState(shown);
  if (shown && !live) setLive(true);

  useEffect(() => {
    const el = glass.current;
    if (!el || !live) return;
    // An even tint across the whole card: the wallpaper's darker lower half no
    // longer turns the glass muddy (the veil in CSS evens out what's left).
    // Under dark text the card skips the engine's wallpaper veil (that one is for
    // the Island's small text): with it, light wallpapers turned the card into a
    // flat white slab.
    // The glass fades with the card as it leaves for the Island (scrolling past
    // the top), so no empty slab is left behind while the text fades.
    // Round 11 (owner): a clear body, not a milky one. The tint is cut to 0.12 (light
    // glass under dark text) and 0.22 (a darker glass under light text, on dark
    // wallpapers); the wallpaper under the text is blurred instead (shader.ts), and
    // the CSS veil only deepens a little toward the bottom (globals.css, round 11).
    return engine.register(el, "desktop", { tint: scene.ink === "dark" ? 0.12 : 0.22, shadow: 0.22, lightVeil: 0, fade: wrap.current });
  }, [live, scene.ink]);

  useLayoutEffect(() => {
    const el = glass.current;
    if (!el || !onSize) return;
    const report = () => onSize(el.offsetWidth, el.offsetHeight);
    const ro = new ResizeObserver(report);
    ro.observe(el);
    report();
    return () => ro.disconnect();
  }, [onSize]);

  const { tilt, sheen, glint } = useCardTilt(shown && !narrow && !reduced && !demo);
  // Centred on the desktop (owner, round 9); on phones it spans the width, left-aligned text.
  // Round 11: by breakpoint in CSS (md, the same 768px as `narrow`), not from `narrow`, so
  // the server's HTML is already right on a phone and hydration changes nothing (LCP, CLS).

  return (
    <motion.div
      ref={wrap}
      className="hero-card-wrap"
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
      <div ref={tilt} className="hc-tilt">
        <div ref={glass} className={`glass hero-card relative overflow-hidden ${reduced ? "" : "island-intro"} is-center`} style={{ borderRadius: 16 }}>
          {/* The slab's body: a bevel lit from the Scene's light, the veil under the text, and a sheen that follows the cursor. */}
          <span className="hc-body" aria-hidden>
            <span ref={sheen} className="hc-sheen" />
          </span>

          <div className="hero-card-text relative md:text-center">
            <Headline className="font-display text-[38px] font-medium leading-[40px] tracking-[-0.025em] text-[var(--ink)] md:text-[clamp(44px,3.7vw,68px)] md:leading-[1.02]" />
            {/* One line: what it is, and the useful side. */}
            <p className={`hc-sub mt-3 text-balance text-[15px] leading-[22px] md:mt-4 md:text-[16px] md:leading-[24px] min-[100rem]:text-[17px] min-[100rem]:leading-[26px] max-w-[30em] md:mx-auto md:max-w-[34em]`}>
              A dock, a live Island and {SCENE_COUNT_WORD} Scenes, with quick settings one click away.
            </p>

            {LAUNCHED ? (
            <div className="mt-6 flex flex-wrap items-center gap-2.5 md:mt-7 md:justify-center">
              <BuyButton
                theme={scene.ink === "dark" ? "light" : "dark"}
                className="btn-primary inline-flex h-12 items-center justify-between gap-3 rounded-[12px] pl-5 pr-2 text-[15px] font-semibold max-md:w-full"
              >
                Buy Kaleo Dock
                {/* The chip deepens the accent under light text and lifts it under dark text, so the small price holds AA. */}
                <PriceChip className={`[&>span:first-child]:opacity-100 ${scene.ink === "dark" ? "bg-[rgb(0_0_0/0.22)]" : "bg-[rgb(255_253_248/0.3)]"}`} />
              </BuyButton>
              <TrialButton className="btn-ghost inline-flex h-12 items-center justify-center rounded-[12px] px-5 text-[15px] font-semibold max-md:w-full">
                Download free trial
              </TrialButton>
            </div>
            ) : (
              // Until launch: the launch email, right under the headline (round 13).
              <LaunchSignup source="hero" surface="glass" align="center" className="mt-6 md:mt-7" />
            )}
            <TrustRow className="mt-5 md:justify-center" />
          </div>

          {/* The refraction edge: the rim catches the Scene's light, and a glint where the cursor is. */}
          <span className="hc-rim" aria-hidden>
            <span className="hc-rim-light" />
            <span ref={glint} className="hc-rim-glint" />
          </span>
        </div>
      </div>
    </motion.div>
  );
}

"use client";

import { Pause16Filled, Play16Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Activity, startTransition, useEffect, useRef, useState } from "react";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import type { SceneId } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { Desk } from "./showcase/Desk";
import { BAR, CAPTIONS, DOCK_MARGIN, STEPS, STILL, TOTAL, VH, VW, stepAt } from "./showcase/script";
import { WALL_FALLBACK } from "./showcase/wallpaper";

/**
 * "Real desktop": Kaleo Dock on a working Windows desk, as a short loop.
 * Spotify opens from the dock, the Island picks up the song, the desk switches
 * to Night and back.
 *
 * Light by design: the desk mounts only once it is within a screen of the
 * viewport, sleeps (React Activity, so its live widgets stop ticking) when it
 * is further away, and the loop clock runs only while the frame is on screen
 * in a visible tab. React re-renders only when the loop moves to a new step.
 *
 * `wallpapers` is the map page.tsx builds from public/wallpapers/: with a
 * desktop.(avif|webp|jpg|png) the desk uses that photo (and night.* for the
 * Night Scene, or a dusk grade of the same photo); without one it paints its
 * own mountain lake in idle time.
 */
export function ShowcaseSection({ wallpapers = {} }: { wallpapers?: Partial<Record<SceneId, string>> }) {
  const { reduced } = useScene();
  const frame = useRef<HTMLDivElement>(null);
  const inView = useInView(frame, { amount: 0.3 });
  const [near, setNear] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scale, setScale] = useState(0);
  // Plays on its own unless motion is reduced; the visitor's choice wins.
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reduced;
  const [step, setStep] = useState(0);
  const t = useRef(0);

  // Within a screen of the viewport: mount (once, without blocking a frame), and keep awake.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting);
        if (e.isIntersecting) startTransition(() => setMounted(true));
      },
      { rootMargin: "50% 0px 50% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The desk is drawn at 1440 x 900 and scaled to the frame, like a screenshot.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / VW));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // One clock at 10 Hz, only while playing, on screen and in a visible tab.
  useEffect(() => {
    if (!playing || !inView || !mounted) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      if (document.hidden) {
        last = now;
        return;
      }
      t.current = (t.current + (now - last) / 1000) % TOTAL;
      last = now;
      const s = stepAt(t.current);
      setStep((cur) => (cur === s ? cur : s));
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, inView, mounted]);

  const shown = reduced && choice === null ? STILL : step;
  const s = STEPS[shown];

  return (
    <section id="showcase" className={SECTION}>
      <SectionHeader title="Your desk, with Kaleo Dock." sub="Open Spotify and the Island shows the song. Press Alt + 5 and the whole desk turns to Night." />
      <div
        ref={frame}
        data-has-dock
        role="img"
        aria-label="A Windows desktop with Kaleo Dock: VS Code, Chrome, Discord and Spotify open, the dock with live widgets along the bottom and the Island at the top."
        className="relative mx-auto aspect-[16/10] w-full max-w-[1240px] overflow-hidden rounded-[16px] shadow-[0_30px_70px_-34px_rgb(0_0_0/0.55)]"
        style={{ background: WALL_FALLBACK.day }}
      >
        <div className="absolute left-0 top-0 origin-top-left [content-visibility:auto]" style={{ width: VW, height: VH, transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }} inert aria-hidden>
          <Activity mode={near ? "visible" : "hidden"}>{mounted && <Desk step={s} stepIndex={shown} reduced={reduced} photos={wallpapers} />}</Activity>
        </div>
        {/* A fixed strip over the desk's dock, so the site's own dock steps aside for it. */}
        <div data-own-dock className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: `${((BAR + DOCK_MARGIN + 6) / VH) * 100}%` }} aria-hidden />
      </div>

      <div className="mx-auto mt-4 flex max-w-[1240px] items-start justify-between gap-4">
        <div className="grid min-h-[48px] min-w-0">
          <AnimatePresence initial={false}>
            <motion.p
              key={s.caption}
              className="max-w-[62ch] text-[15.5px] leading-[23px] text-[var(--page-ink)] [grid-area:1/1]"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.25, delay: reduced ? 0 : 0.1 } }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
            >
              <span className="mr-2 font-semibold tabular-nums text-[var(--accent)]">
                {s.caption + 1}/{CAPTIONS.length}
              </span>
              {CAPTIONS[s.caption]}
            </motion.p>
          </AnimatePresence>
        </div>
        <button
          type="button"
          onClick={() => setChoice(!playing)}
          aria-label={playing ? "Pause the desktop loop" : "Play the desktop loop"}
          className="btn-page-ghost grid h-9 w-9 shrink-0 place-items-center rounded-[12px]"
        >
          {playing ? <Pause16Filled /> : <Play16Filled />}
        </button>
      </div>
    </section>
  );
}

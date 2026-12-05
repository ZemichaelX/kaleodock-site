"use client";

import { CheckDraw } from "@/components/motion";
import { AnimatePresence, motion, motionValue, useAnimationControls, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, type CSSProperties } from "react";
import { CAP_LIFT, ScenesWithKai } from "@/components/brand/SceneKai";
import { IslandLive } from "@/components/hero/Island";
import { AppIcon } from "@/components/icons";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { SCENES, SCENE_COUNT_WORD, wallpaperCss, type Scene } from "@/lib/scenes";
import { useScene, useSceneFlags, useActiveSceneId } from "@/lib/state";
import { wallLift } from "@/lib/wallLuma";

export const sceneIntro = {
  title: `${SCENE_COUNT_WORD[0].toUpperCase()}${SCENE_COUNT_WORD.slice(1)} moods. One key.`,
  body: "A Scene changes the wallpaper, dock layout, widgets, accent colour and Do Not Disturb in one press. Set each one to switch on by app or time of day.",
};

const DONE = motionValue(1);

/**
 * A Scene as a glass key cap: the Scene's wallpaper under a glass face, a
 * skirt underneath for depth. The chosen one rises a little, takes a 2px ring
 * in its accent and a check badge; the rest stay flat. Keyboard focus gets the
 * same ring. It presses down on click, and when its Alt + number is pressed.
 * Transform and opacity only: the ring and badge are fixed paint, not animated.
 */
function SceneCap({ s, i, progress }: { s: Scene; i: number; progress?: MotionValue<number> }) {
  // The picked Scene, updated in the click itself: the card answers in the same frame.
  const { setScene, reduced } = useSceneFlags();
  const active = useActiveSceneId() === s.id;
  const face = useAnimationControls();
  const was = useRef(active);
  const p = progress ?? DONE;
  const y = useTransform(p, [0.42 + i * 0.04, 0.8 + i * 0.025], [48, 0]);
  const opacity = useTransform(p, [0.42 + i * 0.04, 0.7 + i * 0.025], [0, 1]);

  // Becoming active (click or Alt + key) presses the cap.
  useEffect(() => {
    if (active && !was.current && !reduced) face.start({ y: [0, 4, 0], transition: { duration: 0.32, times: [0, 0.35, 1], ease: "easeOut" } });
    was.current = active;
  }, [active, reduced, face]);

  const dark = s.ink === "light";
  return (
    <motion.div className="relative h-full min-h-[84px]" style={progress ? { y, opacity } : undefined}>
      {/* The lift is plain CSS (a transform transition), so it never fights the press. */}
      <div className={`scene-cap-lift absolute inset-0 ${active ? "is-active" : ""}`} style={{ ["--cap-lift" as string]: `${-CAP_LIFT}px` }}>
        {/* Skirt: the key's side, visible under the face. */}
        <span className="scene-cap-skirt absolute inset-x-0 bottom-0 top-[5px] rounded-[16px]" aria-hidden />
        <motion.button
          type="button"
          onClick={() => setScene(s.id)}
          aria-pressed={active}
          aria-label={`${s.name} scene, Alt + ${s.key}`}
          whileTap={reduced ? undefined : { y: 4 }}
          animate={face}
          transition={{ type: "spring", stiffness: 700, damping: 30 }}
          className={`scene-cap group relative flex h-[calc(100%-5px)] w-full flex-col justify-between overflow-hidden rounded-[16px] p-3 text-left ${active ? "is-active" : ""}`}
          style={{ ["--cap-accent" as string]: s.accent }}
        >
          <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.06]" style={{ background: wallpaperCss(s) }} aria-hidden />
          <span className="scene-cap-glass absolute inset-0" aria-hidden />
          <span className="relative flex items-center gap-1">
            <kbd className={`scene-kbd ${dark ? "is-dark" : ""}`}>Alt</kbd>
            <kbd className={`scene-kbd ${dark ? "is-dark" : ""}`}>{s.key}</kbd>
          </span>
          <span className={`relative block font-display text-[19px] font-medium leading-none tracking-[-0.015em] ${dark ? "text-[#F6F1EA]" : "text-[#1B1F1D]"}`}>{s.name}</span>
          {/* Always mounted, so the check draws itself when this card becomes the active one. */}
          <span className={`scene-cap-check absolute right-3 top-3 grid h-[22px] w-[22px] place-items-center rounded-[8px] ${active ? "is-on" : ""}`} aria-hidden>
            <CheckDraw done={active} size={14} stroke={2} />
          </span>
        </motion.button>
      </div>
    </motion.div>
  );
}

/** The accent colour washing over the section on a Scene change (an opacity crossfade). */
export function AccentWash({ className = "" }: { className?: string }) {
  const { scene } = useScene();
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      <AnimatePresence initial={false}>
        <motion.div
          key={scene.id}
          className="absolute inset-0"
          style={{ background: `radial-gradient(60% 80% at 20% 100%, ${scene.accent}2E, transparent 70%), radial-gradient(50% 70% at 90% 90%, ${scene.accent}1F, transparent 70%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </AnimatePresence>
    </div>
  );
}

/** The key caps, with Kai standing on the chosen one. */
export function SceneCaps({ progress, className = "", gridClass }: { progress?: MotionValue<number>; className?: string; gridClass: string }) {
  return (
    <ScenesWithKai className={className} gridClass={gridClass} progress={progress}>
      {SCENES.map((s, i) => (
        <SceneCap key={s.id} s={s} i={i} progress={progress} />
      ))}
    </ScenesWithKai>
  );
}

/** A small live desktop for phones and reduced motion: wallpaper, Island and dock, crossfading per Scene. */
function ScenePreview() {
  const { scene } = useScene();
  const s = scene.id === "desktop" ? SCENES[0] : scene;
  return (
    <div data-has-dock className="relative aspect-[16/11] overflow-hidden rounded-[16px] shadow-[0_18px_40px_-20px_rgb(0_0_0/0.5)]">
      <AnimatePresence initial={false}>
        <motion.div
          key={s.id}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
          data-ink={s.ink}
          style={wallLift(s.id) as CSSProperties}
        >
          <div className="absolute inset-0" style={{ background: wallpaperCss(s) }} />
          <div className="preview-glass absolute left-1/2 top-3 flex h-8 max-w-[86%] -translate-x-1/2 items-center overflow-hidden rounded-[16px] px-3 text-[12px] [&:has([data-lead])]:pl-[5px] [&:has([data-lead])]:pr-[10px]">
            <IslandLive scene={s.id} compact />
          </div>
          <div className="preview-glass absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-[14px] p-1.5">
            {s.apps.slice(0, 5).map((a) => (
              <AppIcon key={a} app={a} size={26} onDark={s.ink === "light"} />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
      {/* A stable strip over the preview's dock, so the site dock steps aside for it. */}
      <div data-own-dock className="pointer-events-none absolute inset-x-0 bottom-0 h-14" aria-hidden />
    </div>
  );
}

/** The Scenes section on phones and with reduced motion (no scroll stage). */
export function ScenesStatic() {
  return (
    <section id="scenes" className={`relative ${SECTION}`}>
      <AccentWash />
      <div className="relative">
        <SectionHeader title={sceneIntro.title} sub={sceneIntro.body} />
        <ScenePreview />
        <SceneCaps className="mt-6" gridClass="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 [&>*]:h-[88px]" />
      </div>
    </section>
  );
}

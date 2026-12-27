"use client";

import { KitPause16 } from "@/components/icons/kitset/KitPause16";
import { KitPlay16 } from "@/components/icons/kitset/KitPlay16";
import { ScrollRow } from "@/components/kit/ScrollRow";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type RefObject } from "react";
import { DESK_FRAME, SECTION_DARK, SectionHeader } from "@/components/sections/SectionHeader";
import { wallSources, type Box } from "@/components/sections/showcase/deskKit";
import { TourStage } from "@/components/sections/tour/TourStage";
import { CHAPTERS, tourReduce, type TourAction } from "@/components/sections/tour/model";
import { CHAPTER_SCRIPTS } from "@/components/sections/tour/scripts";
import { DemoCursor, offersPause, useDemo, useLazyMount, type DemoApi } from "@/lib/demo";
import { SCENES, SCENE_BY_ID, wallpaperCss, type SceneId } from "@/lib/scenes";
import { LiveContext, RealClock, useSceneFlags } from "@/lib/state";
import type { Gallery } from "@/lib/wallpaperGallery";

/** Set when public/demo/demo.mp4 exists; the video then replaces the simulation. */
import { DemoVideoContext } from "./DemoVideo";
import { SEL, SEL_INK } from "@/components/ui/Selected";
export { DemoVideoContext };

/** How long the Island says an app launched. */
const LAUNCH_MS = 2400;

/**
 * Try it (round 10, restyled in round 14 from Figma 145:6265 / 146:6073): one
 * interactive desk with four chapters, Scenes, the Island, Control Center and
 * Edit mode, picked from tabs above the desk. Each chapter is played by a
 * scripted cursor that clicks the same controls a visitor can; any input hands
 * the desk over. A dark section; the tabs and the play button wear the desk's
 * accent mark.
 */
export function TourSection({ wallpapers = {}, gallery = {} }: { wallpapers?: Partial<Record<SceneId, string>>; gallery?: Gallery }) {
  const video = useContext(DemoVideoContext);
  return video ? <VideoTour src={video} /> : <SimTour wallpapers={wallpapers} gallery={gallery} />;
}

/**
 * The desk's design box. A frame under 640 wide gets the phone desk at its own
 * size (Figma 358 x 560); wider frames get the desktop desk, drawn at no less
 * than 1100 wide and scaled down to fit, like a screenshot, so it never crowds.
 */
function useTourBox(): [RefObject<HTMLDivElement | null>, Box | null] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const fw = e.contentRect.width;
      const fh = e.contentRect.height;
      if (!fw || !fh) return;
      const phone = fw < 640;
      const w = Math.round(Math.max(fw, phone ? 340 : 1100));
      const scale = fw / w;
      const h = Math.round(fh / scale);
      setBox((b) => (b && b.w === w && b.h === h && Math.abs(b.scale - scale) < 0.001 ? b : { w, h, scale, size: phone ? "sm" : "lg" }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box];
}

function SimTour({ wallpapers, gallery }: { wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery }) {
  const { reduced } = useSceneFlags();
  const [frameRef, box] = useTourBox();
  const [chapter, setChapter] = useState(0);
  const [progress, setProgress] = useState(0);
  const current = useRef(0);
  // KD tester: a chapter the visitor picked stays. Its script plays, then the desk holds its end
  // state, with no move on to the next chapter, also after an idle replay or Play.
  const picked = useRef(false);
  const [s, dispatch] = useReducer(tourReduce, CHAPTERS[0].start);
  const walls = useMemo(() => wallSources(wallpapers, gallery), [wallpapers, gallery]);

  const [near, mounted, seen] = useLazyMount(frameRef);

  // Reduced motion: each chapter is shown as its still state, and the visitor clicks through.
  const stateFor = useCallback((c: number) => (reduced ? CHAPTERS[c].still : CHAPTERS[c].start), [reduced]);
  useEffect(() => {
    dispatch({ type: "reset", state: stateFor(current.current) });
  }, [stateFor]);

  // The Island names a new Scene for a moment.
  useEffect(() => {
    if (!s.hello) return;
    const t = window.setTimeout(() => dispatch({ type: "helloDone" }), reduced ? 900 : 1400);
    return () => window.clearTimeout(t);
  }, [s.hello, s.scene, reduced]);

  // An app launched shows for a moment, then the Island goes back to what it was showing.
  useEffect(() => {
    if (s.moment !== "app") return;
    const t = window.setTimeout(() => dispatch({ type: "launchDone" }), LAUNCH_MS);
    return () => window.clearTimeout(t);
  }, [s.moment, s.app]);

  const show = useCallback(
    (c: number) => {
      current.current = c;
      setChapter(c);
      setProgress(0);
      dispatch({ type: "reset", state: stateFor(c) });
    },
    [stateFor],
  );

  const script = useCallback(
    async (api: DemoApi) => {
      const c = current.current;
      const steps = CHAPTER_SCRIPTS[CHAPTERS[c].id];
      setProgress(0);
      for (let i = 0; i < steps.length; i++) {
        await steps[i](api, dispatch);
        setProgress((i + 1) / steps.length);
      }
      await api.wait(1200);
      if (picked.current) {
        await api.rest({ x: 0.6, y: 0.4 });
        // Held until something stops the run (input, Pause, another pick, off screen).
        for (;;) await api.wait(60_000);
      }
      const next = (c + 1) % CHAPTERS.length;
      api.act(() => show(next), `chapter ${CHAPTERS[next].id}`);
      await api.rest({ x: 0.6, y: 0.4 });
    },
    [show],
  );

  const reset = useCallback(() => {
    setProgress(0);
    dispatch({ type: "reset", state: stateFor(current.current) });
  }, [stateFor]);

  // When the script plays is the demo machine's call (src/lib/demo/machine.ts); the button only sends it events.
  const { rootRef, layerRef, status, send } = useDemo({ name: "tour", ready: mounted && !reduced, script, reset });
  const showsPause = offersPause(status);

  const pick = (c: number) => {
    picked.current = true;
    show(c);
    send({ type: "chapterSelect" });
  };

  // Alt + a number works on this desk too while it's on screen (the page's own Scene changes as well).
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      const el = rootRef.current;
      if (!m || !el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < window.innerHeight * 0.3 || r.top > window.innerHeight * 0.7) return;
      const n = Number(m[1]);
      const id: SceneId | undefined = n === 0 ? "desktop" : SCENES.find((x) => x.key === n)?.id;
      if (id) dispatch({ type: "scene", id } satisfies TourAction);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mounted, rootRef]);

  const ch = CHAPTERS[chapter];
  // The wallpaper on the desk: the Scene's own, the Desktop's too (round 32).
  const look = s.scene;
  const lookScene = SCENE_BY_ID[look];
  // Round 25c (owner): the tabs and the play button are page controls, outside the desk: the
  // page's accent, the one selected style (ui/Selected.tsx), not the desk's.

  return (
    <section id="try" className={SECTION_DARK} data-tone="dark">
      <SectionHeader className="r14-head" wide title="Try the dock here before you install it" sub={<><span className="max-md:hidden">One desk, four chapters. Pick one and watch, or click anything on the desk yourself.</span><span className="md:hidden">Scenes, the Island, Control Center and widgets, on a real desk.</span></>} />

      {/* The chapters, above the desk. data-dock-clear: never under a dock on phones. */}
      <div data-dock-clear className="mb-4 flex items-center justify-between gap-3 md:mb-5">
        <ScrollRow className="min-w-0" rowClassName="tt-tabs gap-0.5 rounded-[12px] p-[3px]" rowProps={{ role: "tablist" }} label="Chapters" items="chapters" active={chapter}>
          {CHAPTERS.map((c, i) => {
            const on = i === chapter;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => pick(i)}
                className={`tt-tab relative h-7 shrink-0 overflow-hidden rounded-[9px] px-[9px] text-[12px] font-semibold leading-4 md:h-[34px] md:px-4 md:text-[14px] md:leading-[18px] md:tracking-[-0.005em] ${on ? `is-on ${SEL_INK}` : ""}`}
              >
                {on && <motion.span layoutId="tt-tab-pill" layoutDependency={c.id} className={`tt-tab-pill ${SEL} absolute inset-0 rounded-[9px]`} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 38 }} />}
                <span className="relative">{c.short}</span>
                {/* The playing chapter's progress, a hairline along the bottom of its tab. */}
                {on && !reduced && (
                  <span className="absolute inset-x-3 bottom-[3px] h-[2px] overflow-hidden rounded-full bg-[rgb(22_24_27/0.14)]" aria-hidden>
                    <span className="absolute inset-0 origin-left bg-[rgb(22_24_27/0.55)] transition-transform duration-500 ease-out" style={{ transform: `scaleX(${progress})` }} />
                  </span>
                )}
              </button>
            );
          })}
        </ScrollRow>
        {!reduced && (
          <button
            type="button"
            data-demo-control
            onClick={() => send({ type: showsPause ? "userPause" : "userPlay" })}
            aria-label={showsPause ? "Pause the tour" : "Play the tour"}
            className="tt-play grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] md:h-10 md:w-10"
          >
            {showsPause ? <KitPause16 style={{ width: 16, height: 16 }} /> : <KitPlay16 style={{ width: 16, height: 16 }} />}
          </button>
        )}
      </div>

      <div ref={rootRef} className="relative">
        <div
          ref={frameRef}
          role="tabpanel"
          aria-label={`Kaleo Dock desk: ${ch.title}`}
          // KD-467: a bright desk inside a dark section (lib/navBand.ts): the nav keeps Dark with the strong guard
          // over it; unmarked, its light ink met the wallpaper through the Buy pill (3.98:1, CI 1536 light launched).
          data-band="mixed-dark"
          className={`relative aspect-[358/560] w-full select-none overflow-hidden rounded-[16px] sm:aspect-[16/9] md:rounded-[20px] ${DESK_FRAME}`}
          style={{ background: wallpaperCss(lookScene, "blur") }}
        >
          <Activity mode={near ? "visible" : "hidden"}>
            <LiveContext.Provider value={seen}>
              {/* KD-467: a dock the visitor can use shows their own time too. */}
              <RealClock>{mounted && box && <TourStage box={box} s={s} dispatch={dispatch} reduced={reduced} walls={walls} />}</RealClock>
            </LiveContext.Provider>
          </Activity>
        </div>
        {!reduced && mounted && <DemoCursor layerRef={layerRef} />}
      </div>

      {/* What the chapter shows, under the desk. */}
      <div className="mt-4 grid min-h-[72px] max-w-[720px] md:mt-5 md:min-h-[48px]" aria-live="polite">
        <AnimatePresence initial={false}>
          <motion.p
            key={chapter}
            className="t-body text-[var(--page-ink-2)] [grid-area:1/1]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: reduced ? 0 : 0.25 }}
          >
            {ch.caption}
          </motion.p>
        </AnimatePresence>
      </div>
    </section>
  );
}

/** A real recording, when there is one: plays muted while on screen. */
function VideoTour({ src }: { src: string }) {
  const { reduced } = useSceneFlags();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !reduced) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [reduced]);
  return (
    <section id="try" className={SECTION_DARK} data-tone="dark">
      <SectionHeader className="r14-head" wide title="Try the dock here before you install it" sub="Scenes, the Island, Control Center and widgets, on a real desk." />
      {/* Capped to the screen like the simulated desk; the recording is letterboxed, never cropped. */}
      <div className={`relative aspect-[16/9] w-full overflow-hidden rounded-[20px] bg-[#101214] ${DESK_FRAME}`}>
        <video ref={ref} src={src} muted loop playsInline controls preload="metadata" className="absolute inset-0 h-full w-full object-contain" />
      </div>
    </section>
  );
}

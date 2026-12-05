"use client";

import { Pause16Filled, Play16Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { DESK_FRAME, SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { BAR, DOCK_BOTTOM, useStageBox, wallSources } from "@/components/sections/showcase/deskKit";
import { TourStage } from "@/components/sections/tour/TourStage";
import { CHAPTERS, tourReduce, type TourAction } from "@/components/sections/tour/model";
import { CHAPTER_SCRIPTS } from "@/components/sections/tour/scripts";
import { DemoCursor, offersPause, useDemo, useLazyMount, type DemoApi } from "@/lib/demo";
import { SCENES, SCENE_BY_ID, wallpaperCss, type SceneId } from "@/lib/scenes";
import { SECTION_WALL } from "@/lib/sectionWalls";
import { LiveContext, useSceneFlags } from "@/lib/state";
import type { Gallery } from "@/lib/wallpaperGallery";

/** Set when public/demo/demo.mp4 exists; the video then replaces the simulation. */
import { DemoVideoContext } from "./DemoVideo";
import { wallLift } from "@/lib/wallLuma";
export { DemoVideoContext };

/**
 * Try it (round 10): one interactive desk with four chapters, Scenes, the
 * Island, Control Center and Edit mode, picked from tabs above the desk. Each
 * chapter is played by a scripted cursor that clicks the same controls a
 * visitor can; any input hands the desk over. It replaces "Your desk" and
 * "See it in action".
 */
export function TourSection({ wallpapers = {}, gallery = {} }: { wallpapers?: Partial<Record<SceneId, string>>; gallery?: Gallery }) {
  const video = useContext(DemoVideoContext);
  return video ? <VideoTour src={video} /> : <SimTour wallpapers={wallpapers} gallery={gallery} />;
}

function SimTour({ wallpapers, gallery }: { wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery }) {
  const { reduced } = useSceneFlags();
  const [frameRef, box] = useStageBox(600);
  const [chapter, setChapter] = useState(0);
  const [progress, setProgress] = useState(0);
  const current = useRef(0);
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
  const strip = box ? (BAR + DOCK_BOTTOM + 8) * box.scale : 86;

  return (
    <section id="try" className={SECTION}>
      {/* Header, chapter tabs and desk sit on the site container: one left edge, the full width (see SectionHeader.tsx). */}
      <div>
        <SectionHeader title="Try it." sub="One desk, four things to try. Pick a chapter and watch, or click anything on the desk yourself." />

        {/* The chapters, above the desk. data-dock-clear: never under a dock on phones. */}
        <div data-dock-clear className="mb-4 flex items-center justify-between gap-3">
          <div className="page-seg flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-[14px] p-1 md:flex-none" role="tablist" aria-label="Chapters">
            {CHAPTERS.map((c, i) => {
              const on = i === chapter;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => pick(i)}
                  className={`page-seg-btn relative flex h-10 shrink-0 flex-col justify-center overflow-hidden rounded-[10px] px-3.5 text-[14px] font-semibold sm:px-4 ${on ? "is-on" : ""}`}
                >
                  <span className="relative">{c.short}</span>
                  {/* The playing chapter's progress, along the bottom of its tab. */}
                  {on && (
                    <span className="absolute inset-x-3 bottom-1 h-[2px] overflow-hidden rounded-full bg-[rgb(var(--ink-rgb)/0.12)]" aria-hidden>
                      <span className="absolute inset-0 origin-left bg-[var(--accent)] transition-transform duration-500 ease-out" style={{ transform: `scaleX(${reduced ? 1 : progress})` }} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!reduced && (
            <button
              type="button"
              data-demo-control
              onClick={() => send({ type: showsPause ? "userPause" : "userPlay" })}
              aria-label={showsPause ? "Pause the tour" : "Play the tour"}
              className="btn-page-ghost grid h-10 w-10 shrink-0 place-items-center rounded-[12px]"
            >
              {showsPause ? <Pause16Filled /> : <Play16Filled />}
            </button>
          )}
        </div>

        <div ref={rootRef} className="relative">
          <div
            ref={frameRef}
            data-has-dock
            // With no Scene on, the desk sits on Code's dark wallpaper, so its glass and text go dark-glass, light-ink (globals.css, Round 9).
            data-wall-ink={s.scene === "desktop" ? SCENE_BY_ID[SECTION_WALL.tour].ink : undefined}
            role="tabpanel"
            aria-label={`Kaleo Dock desk: ${ch.title}`}
            className={`sec-desk relative aspect-[4/5] w-full select-none overflow-hidden rounded-[16px] shadow-[0_24px_60px_-30px_rgb(0_0_0/0.5)] sm:aspect-[16/10] ${DESK_FRAME}`}
            style={{ background: wallpaperCss(SCENE_BY_ID[s.scene === "desktop" ? SECTION_WALL.tour : s.scene]), ...wallLift(s.scene === "desktop" ? SECTION_WALL.tour : s.scene) }}
          >
            <Activity mode={near ? "visible" : "hidden"}>
              <LiveContext.Provider value={seen}>{mounted && box && <TourStage box={box} s={s} dispatch={dispatch} reduced={reduced} walls={walls} />}</LiveContext.Provider>
            </Activity>
            <div data-own-dock className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: strip }} aria-hidden />
          </div>
          {!reduced && mounted && <DemoCursor layerRef={layerRef} />}
        </div>

        {/* What the chapter shows, under the desk. */}
        <div className="mt-4 grid min-h-[48px] max-w-[66ch]" aria-live="polite">
          <AnimatePresence initial={false}>
            <motion.p
              key={chapter}
              className="text-[15.5px] leading-[23px] text-[var(--page-ink)] [grid-area:1/1]"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: reduced ? 0 : 0.25 }}
            >
              {ch.caption}
            </motion.p>
          </AnimatePresence>
        </div>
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
    <section id="try" className={SECTION}>
      <div>
        <SectionHeader title="Try it." sub="Scenes, the Island, Control Center and Edit mode, on a real desk." />
        {/* Capped to the screen like the simulated desk; the recording is letterboxed, never cropped. */}
        <div className={`relative aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-[#101214] ${DESK_FRAME}`}>
          <video ref={ref} src={src} muted loop playsInline controls preload="metadata" className="absolute inset-0 h-full w-full object-contain" />
        </div>
      </div>
    </section>
  );
}

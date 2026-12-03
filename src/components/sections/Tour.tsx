"use client";

import { Pause16Filled, Play16Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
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
export const DemoVideoContext = createContext<string | null>(null);

/**
 * See it in action: five short chapters on a small desk. The dock, the
 * Island, Scenes, Edit mode and Control Center, each played by a scripted
 * cursor that clicks the same controls a visitor can. Pick any chapter, or
 * click anything on the desk, at any time.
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
    <section id="tour" className={SECTION}>
      {/* Header and desk sit on the site container: one left edge, the full width (see SectionHeader.tsx). */}
      <div>
      <SectionHeader title="See it in action." sub="The dock, the Island, Scenes, Edit mode and Control Center, one at a time. Pick a chapter, or click anything on the desk." />
      <div ref={rootRef} className="relative">
        <div
          ref={frameRef}
          data-has-dock
          // With no Scene on, the desk sits on Code's dark wallpaper, so its glass and text go dark-glass, light-ink (globals.css, Round 9).
          data-wall-ink={s.scene === "desktop" ? SCENE_BY_ID[SECTION_WALL.tour].ink : undefined}
          role="group"
          aria-label={`Kaleo Dock demo desk: ${ch.title}`}
          className={`sec-desk relative aspect-[4/5] w-full select-none overflow-hidden rounded-[16px] shadow-[0_24px_60px_-30px_rgb(0_0_0/0.5)] sm:aspect-[16/10] ${DESK_FRAME}`}
          style={{ background: wallpaperCss(SCENE_BY_ID[s.scene === "desktop" ? SECTION_WALL.tour : s.scene]) }}
        >
          <Activity mode={near ? "visible" : "hidden"}>
            <LiveContext.Provider value={seen}>{mounted && box && <TourStage box={box} s={s} dispatch={dispatch} reduced={reduced} walls={walls} />}</LiveContext.Provider>
          </Activity>
          {/* Stable marker where the desk's dock sits, so the site dock can tuck away (see useTuck). */}
          <div data-own-dock className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: strip }} aria-hidden />
        </div>
        {!reduced && mounted && <DemoCursor layerRef={layerRef} />}
      </div>

      {/* data-dock-clear: the site dock tucks away instead of covering these controls on phones. */}
      <div data-dock-clear className="mt-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-8">
        <div className="grid min-h-[72px] md:max-w-[60ch]" aria-live="polite">
          <AnimatePresence initial={false}>
            <motion.div
              key={chapter}
              className="[grid-area:1/1]"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: reduced ? 0 : 0.25 }}
            >
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                {chapter + 1} / {CHAPTERS.length} · {ch.title}
              </p>
              <p className="mt-1 text-[15.5px] leading-[23px] text-[var(--page-ink)]">{ch.caption}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center" role="group" aria-label="Chapters">
            {CHAPTERS.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => pick(i)}
                aria-label={`Chapter ${i + 1}: ${c.title}`}
                aria-current={i === chapter ? "step" : undefined}
                title={c.title}
                className="group flex w-[52px] flex-col gap-1.5 px-1 py-2.5 text-left sm:w-[68px]"
              >
                <span className="tour-dot relative block h-1.5 w-full overflow-hidden rounded-full">
                  <span
                    className="absolute inset-0 origin-left bg-[var(--accent)] transition-transform duration-500 ease-out"
                    style={{ transform: `scaleX(${i < chapter ? 1 : i > chapter ? 0 : reduced ? 1 : progress})` }}
                  />
                </span>
                <span
                  className={`text-[12px] font-medium leading-[14px] transition-colors ${i === chapter ? "text-[var(--page-ink)]" : "text-[var(--page-ink-2)] group-hover:text-[var(--page-ink)]"}`}
                >
                  {c.short}
                </span>
              </button>
            ))}
          </div>
          {!reduced && (
            <button
              type="button"
              data-demo-control
              onClick={() => send({ type: showsPause ? "userPause" : "userPlay" })}
              aria-label={showsPause ? "Pause the tour" : "Play the tour"}
              className="btn-page-ghost ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-[12px]"
            >
              {showsPause ? <Pause16Filled /> : <Play16Filled />}
            </button>
          )}
        </div>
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
    <section id="tour" className={SECTION}>
      <div>
        <SectionHeader title="See it in action." sub="The dock, the Island, Scenes, Edit mode and Control Center, on a real desk." />
        {/* Capped to the screen like the simulated desk; the recording is letterboxed, never cropped. */}
        <div className={`relative aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-[#101214] ${DESK_FRAME}`}>
          <video ref={ref} src={src} muted loop playsInline controls preload="metadata" className="absolute inset-0 h-full w-full object-contain" />
        </div>
      </div>
    </section>
  );
}

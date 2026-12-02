"use client";

import { ArrowCounterclockwise16Regular, Pause16Filled, Play16Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { CHAPTERS, VH, VW } from "@/components/sections/tour/script";
import { Stage } from "@/components/sections/tour/Stage";
import { useScene } from "@/lib/state";

/** Set when public/demo/demo.mp4 exists; the video then replaces the simulation. */
export const DemoVideoContext = createContext<string | null>(null);

const SHORT = ["Dock", "Widgets", "Scenes", "Glass", "Build"];

/**
 * See it in action: a scripted demo on a simulated 1280 x 800 desktop.
 *
 * Each chapter is its own timeline. One clock (`t`, seconds into the current
 * chapter) runs on requestAnimationFrame only while playing, on screen and in
 * a visible tab. The stage is keyed by chapter and run, so a chapter always
 * starts from its own clean first frame; inside it, React re-renders only on
 * discrete steps and everything that moves is a motion value derived from `t`.
 */
export function TourSection() {
  const video = useContext(DemoVideoContext);
  const { reduced } = useScene();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.4 });
  // Plays on its own unless motion is reduced; the visitor's choice wins.
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reduced;
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / VW));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [chapter, setChapter] = useState(0);
  // Bumped on every jump, so even the same chapter restarts from its first frame.
  const [run, setRun] = useState(0);
  const t = useMotionValue(0);
  const current = useRef(0);

  const jump = (c: number) => {
    current.current = c;
    t.set(0);
    setChapter(c);
    setRun((r) => r + 1);
  };

  useEffect(() => {
    if (!playing || !inView || video) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // rAF stops in hidden tabs; the clamp keeps it from jumping on return.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const next = t.get() + dt;
      if (next >= CHAPTERS[current.current].duration) {
        const c = (current.current + 1) % CHAPTERS.length;
        current.current = c;
        t.set(0);
        setChapter(c);
        setRun((r) => r + 1);
      } else {
        t.set(next);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView, t, video]);

  const progress = useTransform(t, (v) => Math.min(1, v / CHAPTERS[chapter].duration));

  return (
    <section id="tour" className={SECTION}>
      <SectionHeader title="See it in action." sub="Forty seconds with Kaleo Dock on a real-sized desktop: the dock, widgets, Scenes, glass and building your own dock." />
      <div
        ref={box}
        data-has-dock
        role={video ? undefined : "img"}
        aria-label={video ? undefined : "Kaleo Dock running on a Windows desktop, played as a short demo"}
        className="relative mx-auto aspect-[16/10] w-full max-w-[1120px] select-none overflow-hidden rounded-[16px] bg-[#101214] shadow-[0_24px_60px_-30px_rgb(0_0_0/0.5)]"
      >
        {video ? (
          <DemoVideo src={video} inView={inView} />
        ) : (
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: VW, height: VH, transform: `scale(${scale})` }} aria-hidden inert>
            <Stage key={`${chapter}-${run}`} ch={CHAPTERS[chapter]} t={t} reduced={reduced} scale={scale} />
            {/* Stable marker where the simulated dock sits, so the site dock can tuck away (see useTuck). */}
            <div data-own-dock className="pointer-events-none absolute bottom-0 left-[180px] right-[180px] h-[96px]" />
          </div>
        )}
      </div>

      {!video && (
        // data-dock-clear: the site dock tucks away instead of covering these controls on phones.
        <div data-dock-clear className="mx-auto mt-4 flex max-w-[1120px] flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-8">
          {/* Caption */}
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
                  {chapter + 1} / {CHAPTERS.length} · {CHAPTERS[chapter].title}
                </p>
                <p className="mt-1 text-[15.5px] leading-[23px] text-[var(--page-ink)]">{CHAPTERS[chapter].caption}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          {/* Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex items-center" role="group" aria-label="Chapters">
              {CHAPTERS.map((c, i) => (
                <ChapterDot key={c.title} i={i} chapter={chapter} progress={progress} title={c.title} short={SHORT[i]} onClick={() => jump(i)} />
              ))}
            </div>
            <button type="button" onClick={() => setChoice(!playing)} aria-label={playing ? "Pause the tour" : "Play the tour"} className="btn-page-ghost ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-[12px]">
              {playing ? <Pause16Filled /> : <Play16Filled />}
            </button>
            <button
              type="button"
              onClick={() => {
                jump(0);
                setChoice(true);
              }}
              aria-label="Replay the tour from the start"
              className="btn-page-ghost grid h-9 w-9 shrink-0 place-items-center rounded-[12px]"
            >
              <ArrowCounterclockwise16Regular />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/** A chapter button: a bar that fills as the chapter plays (scaleX only), with its name on wider screens. */
function ChapterDot({ i, chapter, progress, title, short, onClick }: { i: number; chapter: number; progress: MotionValue<number>; title: string; short: string; onClick: () => void }) {
  const fill = i < chapter ? 1 : i > chapter ? 0 : progress;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Chapter ${i + 1}: ${title}`}
      aria-current={i === chapter ? "step" : undefined}
      title={title}
      className="group flex w-[44px] flex-col gap-1.5 px-1 py-2.5 text-left sm:w-[60px]"
    >
      <span className="tour-dot relative block h-1.5 w-full overflow-hidden rounded-full">
        <motion.span className="absolute inset-0 origin-left bg-[var(--accent)]" style={{ scaleX: fill }} />
      </span>
      <span
        className={`hidden text-[12px] font-medium leading-[14px] transition-colors sm:block ${
          i === chapter ? "text-[var(--page-ink)]" : "text-[var(--page-ink-2)] group-hover:text-[var(--page-ink)]"
        }`}
      >
        {short}
      </span>
    </button>
  );
}

/** A real recording, when there is one: plays muted while on screen. */
function DemoVideo({ src, inView }: { src: string; inView: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const { reduced } = useScene();
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (inView && !reduced) v.play().catch(() => {});
    else v.pause();
  }, [inView, reduced]);
  return <video ref={ref} src={src} muted loop playsInline controls preload="metadata" className="absolute inset-0 h-full w-full object-cover" />;
}

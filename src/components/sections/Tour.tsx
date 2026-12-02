"use client";

import { ArrowCounterclockwise16Regular, Pause16Filled, Play16Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView, useMotionValue, useTransform } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { IslandLive } from "@/components/hero/Island";
import { BrowserApp, BrowserTabIcon, DesktopIcons, ExplorerApp, GradientIcon, TabBar } from "@/components/hero/desktopApps";
import { Folder24Filled } from "@fluentui/react-icons";
import { AppIcon } from "@/components/icons";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { SCENE_BY_ID, wallpaperCss, type AppId, type GlassStyle, type SceneId } from "@/lib/scenes";
import { useScene } from "@/lib/state";

/** Set when public/demo/demo.mp4 exists; the video then replaces the simulation. */
export const DemoVideoContext = createContext<string | null>(null);

/* ---------- The script ---------- */

type Step = {
  at: number;
  chapter: number;
  scene: SceneId;
  island: SceneId;
  glass: GlassStyle;
  /** Cursor position in % of the frame, or null when it's off screen. */
  cursor: [number, number] | null;
  /** Dock icon under the cursor (magnified), -1 for none. */
  hover: number;
  edit: boolean;
  /** The Figma icon has landed in the dock. */
  flown: boolean;
  /** A key cap on screen, like "Alt 2". */
  keycap?: string;
  /** The window in front. */
  front: WinId;
};

type WinId = "explorer" | "browser";

const CHAPTERS = [
  { title: "The dock", caption: "Your apps and live widgets in one dock. Point at it and it grows." },
  { title: "The Island", caption: "The Island changes shape for what's happening: a song, your timer, the next meeting." },
  { title: "Scenes", caption: "One key changes the whole desk: wallpaper, dock, widgets and Do Not Disturb." },
  { title: "Glass styles", caption: "Clear, Frost, Prism or Solid. The dock and the Island switch together." },
  { title: "Build your dock", caption: "Press Edit, then drag apps and widgets in. Your setup is saved." },
];

const base = { scene: "focus" as SceneId, island: "focus" as SceneId, glass: "clear" as GlassStyle, cursor: null, hover: -1, edit: false, flown: false, front: "explorer" as WinId };
const STEPS: Step[] = [
  { ...base, at: 0, chapter: 0, cursor: [92, 70] },
  { ...base, at: 1.6, chapter: 0, cursor: [40, 88], hover: 1 },
  { ...base, at: 3.2, chapter: 0, cursor: [50, 88], hover: 3 },
  { ...base, at: 4.8, chapter: 0, cursor: [58, 88], hover: 5 },
  { ...base, at: 6.4, chapter: 0, cursor: [80, 60] },
  { ...base, at: 8, chapter: 1, island: "chill", cursor: [72, 18] },
  { ...base, at: 9, chapter: 1, island: "chill", cursor: [72, 18], front: "browser" },
  { ...base, at: 10.7, chapter: 1, island: "focus", cursor: [88, 46], front: "browser" },
  { ...base, at: 13.4, chapter: 1, island: "desktop", cursor: [30, 30], front: "explorer" },
  { ...base, at: 16, chapter: 2, scene: "game", island: "game", keycap: "2" },
  { ...base, at: 18.7, chapter: 2, scene: "chill", island: "chill", keycap: "4" },
  { ...base, at: 21.4, chapter: 2, scene: "night", island: "night", keycap: "5" },
  { ...base, at: 24, chapter: 3, scene: "create", island: "create", glass: "clear", front: "browser" },
  { ...base, at: 25.8, chapter: 3, scene: "create", island: "create", glass: "frost", front: "browser" },
  { ...base, at: 27.6, chapter: 3, scene: "create", island: "create", glass: "prism", front: "browser" },
  { ...base, at: 29.4, chapter: 3, scene: "create", island: "create", glass: "solid", front: "browser" },
  { ...base, at: 31, chapter: 4, scene: "create", island: "create", edit: true, cursor: [86, 88] },
  { ...base, at: 32.8, chapter: 4, scene: "create", island: "create", edit: true, cursor: [40, 64] },
  { ...base, at: 34.6, chapter: 4, scene: "create", island: "create", edit: true, cursor: [66, 88], flown: true },
  { ...base, at: 36.8, chapter: 4, scene: "create", island: "create", edit: false, cursor: [80, 50], flown: true },
];
const TOTAL = 39;
const CH_START = CHAPTERS.map((_, c) => STEPS.find((s) => s.chapter === c)!.at);

function stepAt(t: number) {
  let i = 0;
  for (let k = 0; k < STEPS.length; k++) if (STEPS[k].at <= t) i = k;
  return i;
}

/* ---------- The simulated desktop ---------- */

/** Drawn at 1280 x 800 and scaled to the section, like a screen recording. */
const VW = 1280;
const VH = 800;

const DOCK_APPS: AppId[] = ["chrome", "vscode", "notion", "spotify", "discord", "steam"];
const TRAY_APPS: AppId[] = ["figma", "obs", "firefox", "obsidian", "twitch", "youtube"];

/** Where each window sits per chapter, as offsets from its home, so the desk moves a little. */
const WIN_HOME: Record<WinId, { left: number; top: number; width: number; height: number }> = {
  explorer: { left: 140, top: 140, width: 580, height: 480 },
  browser: { left: 650, top: 120, width: 500, height: 400 },
};
const WIN_MOVES: Record<WinId, [number, number][]> = {
  explorer: [[0, 0], [-20, 10], [30, -10], [-10, 20], [0, -40]],
  browser: [[0, 0], [-40, 0], [20, 20], [-60, 30], [30, -30]],
};

function TourWindow({ id, step }: { id: WinId; step: Step }) {
  const home = WIN_HOME[id];
  const [dx, dy] = WIN_MOVES[id][step.chapter];
  const front = step.front === id;
  return (
    <motion.section
      className="app-window theme-light absolute flex flex-col overflow-hidden"
      style={{ left: home.left, top: home.top, width: home.width, height: home.height, zIndex: front ? 2 : 1 }}
      initial={false}
      animate={{ x: dx, y: dy, scale: front ? 1 : 0.985, opacity: front ? 1 : 0.94 }}
      transition={{ type: "spring", stiffness: 120, damping: 22 }}
      aria-hidden
    >
      {id === "explorer" ? (
        <>
          <TabBar title="Documents" icon={<GradientIcon icon={Folder24Filled} from="#FFD97A" to="#F0A92A" size={16} />} />
          <div className="relative min-h-0 flex-1">
            <ExplorerApp />
          </div>
        </>
      ) : (
        <>
          <TabBar title="The quiet desk" icon={<BrowserTabIcon />} />
          <div className="relative min-h-0 flex-1">
            <BrowserApp />
          </div>
        </>
      )}
    </motion.section>
  );
}

const GLASS_CLASS: Record<GlassStyle, string> = { clear: "is-clear", frost: "is-frost", prism: "is-prism", solid: "is-solid" };

/** Local ink and accent for the frame, from the tour's current Scene. */
function frameVars(id: SceneId, glass: GlassStyle): CSSProperties {
  const s = SCENE_BY_ID[id];
  const light = s.ink === "light" || glass === "solid";
  const rgb = light ? "246 242 234" : "27 31 29";
  return {
    "--ink": light ? "#F6F2EA" : "#1B1F1D",
    "--ink-rgb": rgb,
    "--ink-2": `rgb(${rgb} / 0.72)`,
    "--ink-3": `rgb(${rgb} / 0.5)`,
    "--ink-4": `rgb(${rgb} / 0.18)`,
    "--chip": `rgb(${rgb} / 0.08)`,
    "--accent": s.accent,
    "--accent-ink": s.accentInk,
    "--glass-fb": light ? "rgb(16 18 22 / 0.4)" : "rgb(250 247 240 / 0.46)",
  } as CSSProperties;
}

function Frame({ step }: { step: Step }) {
  const s = SCENE_BY_ID[step.scene];
  const glass = GLASS_CLASS[step.glass];
  const apps = step.flown ? [...DOCK_APPS, "figma" as AppId] : DOCK_APPS;
  return (
    <div className="tour-frame absolute inset-0 overflow-hidden" style={frameVars(step.scene, step.glass)}>
      {/* Wallpaper crossfade */}
      <AnimatePresence initial={false}>
        <motion.div key={s.id} className="absolute inset-0" style={{ background: wallpaperCss(s) }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} />
      </AnimatePresence>

      {/* A real desktop under it all: icons, File Explorer and a browser that trade focus. */}
      <DesktopIcons className="absolute left-3 top-3 flex" />
      <div className="absolute inset-0 z-0">
        <TourWindow id="explorer" step={step} />
        <TourWindow id="browser" step={step} />
      </div>

      {/* Island */}
      <div className="absolute inset-x-0 top-[5%] flex justify-center">
        <motion.div layout layoutDependency={step.island} className={`demo-glass ${glass} grid h-10 items-center overflow-hidden px-3 text-[13px]`} style={{ borderRadius: 16 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
          <AnimatePresence initial={false}>
            <motion.span key={step.island} className="[grid-area:1/1]" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
              <IslandLive scene={step.island} compact />
            </motion.span>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Key cap for the Scene chapter */}
      <AnimatePresence>
        {step.keycap && (
          <motion.div
            key={step.keycap}
            className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.35 }}
          >
            {["Alt", step.keycap].map((k, i) => (
              <motion.kbd
                key={k}
                className="tour-key grid h-16 min-w-16 place-items-center rounded-[12px] px-3 font-sans text-[22px] font-semibold"
                animate={{ y: [0, 4, 0] }}
                transition={{ duration: 0.35, delay: 0.25 + i * 0.05 }}
              >
                {k}
              </motion.kbd>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Glass style label */}
      <AnimatePresence>
        {step.chapter === 3 && (
          <motion.span
            key={step.glass}
            className="absolute left-1/2 top-[40%] -translate-x-1/2 rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2.5 py-1 text-[15px] font-semibold text-[#F4F1EA]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {step.glass === "solid" ? "Solid" : step.glass[0].toUpperCase() + step.glass.slice(1)}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Edit tray */}
      <AnimatePresence>
        {step.edit && (
          <motion.div
            className={`demo-glass ${glass} absolute bottom-[19%] left-1/2 flex -translate-x-1/2 gap-2.5 p-3`}
            style={{ borderRadius: 16 }}
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {TRAY_APPS.map((a) =>
              a === "figma" && step.flown ? (
                <span key={a} className="h-10 w-10 rounded-[10px] bg-[var(--chip)]" />
              ) : (
                <motion.span key={a} layoutId={a === "figma" ? "tour-fly" : undefined} className="block">
                  <AppIcon app={a} size={40} />
                </motion.span>
              ),
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock */}
      <div className="absolute inset-x-0 bottom-[4%] z-10 flex justify-center">
        <motion.div data-own-dock layout layoutDependency={step.flown} className={`demo-glass ${glass} flex items-end gap-1.5 px-2.5 py-2`} style={{ borderRadius: 16 }}>
          {apps.map((a, i) => {
            const d = step.hover < 0 ? 9 : Math.abs(i - step.hover);
            const scale = d === 0 ? 1.4 : d === 1 ? 1.18 : 1;
            return (
              <motion.span
                key={a}
                layoutId={a === "figma" ? "tour-fly" : undefined}
                className={`block origin-bottom ${step.edit ? "wiggle" : ""}`}
                style={{ animationDelay: `${(i % 4) * -0.09}s` }}
                animate={{ scale }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                <AppIcon app={a} size={40} />
              </motion.span>
            );
          })}
          <span className="mx-0.5 h-[60%] w-px self-center bg-[var(--ink-4)]" />
          <span className="flex h-[36px] items-center rounded-[10px] bg-[var(--chip)] px-2.5 text-[13px] font-semibold tabular-nums text-[var(--ink)]">09:41</span>
        </motion.div>
      </div>

      {/* Cursor */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        initial={false}
        animate={step.cursor ? { x: (step.cursor[0] / 100) * VW, y: (step.cursor[1] / 100) * VH, opacity: 1 } : { opacity: 0 }}
        transition={{ type: "spring", stiffness: 60, damping: 16 }}
        aria-hidden
      >
        <svg width="26" height="26" viewBox="0 0 22 22" className="drop-shadow-[0_2px_3px_rgb(0_0_0/0.4)]">
          <path d="M3 2 L3 18 L7.5 14 L10.5 20.5 L13 19.4 L10 13 L16 13 Z" fill="#F7F5F0" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      </motion.div>
    </div>
  );
}

/* ---------- The section ---------- */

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
  const [step, setStep] = useState(0);
  const t = useMotionValue(0);
  const chapter = STEPS[step].chapter;
  const chStart = CH_START[chapter];
  const chEnd = CH_START[chapter + 1] ?? TOTAL;
  const progress = useTransform(t, (v) => Math.min(1, Math.max(0, (v - chStart) / (chEnd - chStart))));

  // Time runs at 10 Hz, only while playing and on screen; React re-renders only when the step changes.
  useEffect(() => {
    if (!playing || !inView || video) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      if (document.hidden) {
        last = performance.now();
        return;
      }
      const now = performance.now();
      let next = t.get() + (now - last) / 1000;
      last = now;
      if (next >= TOTAL) next = 0; // loop
      t.set(next);
      const s = stepAt(next);
      setStep((cur) => (cur === s ? cur : s));
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, inView, t, video]);

  const jump = (c: number) => {
    t.set(CH_START[c]);
    setStep(stepAt(CH_START[c]));
  };

  return (
    <section id="tour" className={SECTION}>
      <SectionHeader title="See it in action." sub="Forty seconds with Kaleo Dock on a real-sized desktop: the dock, the Island, Scenes, glass and building your own dock." />
      <div ref={box} data-has-dock className="relative mx-auto aspect-[16/10] w-full max-w-[1120px] overflow-hidden rounded-[16px] bg-[#101214] shadow-[0_24px_60px_-30px_rgb(0_0_0/0.5)]">
        {video ? (
          <DemoVideo src={video} inView={inView} />
        ) : (
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: VW, height: VH, transform: `scale(${scale})` }}>
            <Frame step={STEPS[step]} />
          </div>
        )}
      </div>

      {!video && (
        <div className="mx-auto mt-4 grid max-w-[1120px] gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          {/* Caption */}
          <div className="min-h-[52px]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={chapter} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }}>
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                  {chapter + 1} / {CHAPTERS.length} · {CHAPTERS[chapter].title}
                </p>
                <p className="mt-1 max-w-[56ch] text-[15.5px] leading-[23px] text-[var(--page-ink)]">{CHAPTERS[chapter].caption}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          {/* Controls */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Chapters">
              {CHAPTERS.map((c, i) => (
                <button
                  key={c.title}
                  type="button"
                  role="tab"
                  aria-selected={i === chapter}
                  aria-label={`Chapter ${i + 1}: ${c.title}`}
                  title={c.title}
                  onClick={() => jump(i)}
                  className="tour-dot relative h-2 overflow-hidden rounded-[2px] transition-[width] duration-300"
                  style={{ width: i === chapter ? 36 : 10 }}
                >
                  {i === chapter && <motion.span className="absolute inset-0 origin-left bg-[var(--accent)]" style={{ scaleX: progress }} />}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setChoice(!playing)} aria-label={playing ? "Pause the tour" : "Play the tour"} className="btn-page-ghost grid h-9 w-9 place-items-center rounded-[12px]">
              {playing ? <Pause16Filled /> : <Play16Filled />}
            </button>
            <button
              type="button"
              onClick={() => {
                jump(0);
                setChoice(true);
              }}
              aria-label="Replay the tour"
              className="btn-page-ghost grid h-9 w-9 place-items-center rounded-[12px]"
            >
              <ArrowCounterclockwise16Regular />
            </button>
          </div>
        </div>
      )}
    </section>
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

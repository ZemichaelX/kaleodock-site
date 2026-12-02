"use client";

import { WeatherMoon24Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { IslandLive } from "@/components/hero/Island";
import { CaptionButtons, SpotifyApp, SpotifyTitle } from "@/components/hero/apps";
import { VsCodeApp, VsCodeTitle } from "@/components/hero/apps2";
import { BrowserApp, BrowserTabIcon, DesktopIcons, TabBar } from "@/components/hero/desktopApps";
import { WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { PartyApp } from "@/components/hero/windows";
import { AppIcon, StartGlyph } from "@/components/icons";
import { SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import {
  BAR,
  DOCK_APPS,
  DOCK_W,
  DOCK_WIDGETS,
  DOCK_X,
  DOCK_Y,
  GAP,
  ICON,
  ISLAND_W,
  PAD,
  SPOTIFY_SLOT,
  VH,
  VW,
  WIN,
  appCenter,
  type DeskScene,
  type IslandMoment,
  type Step,
  type WinId,
} from "./script";
import { WALL_FALLBACK, paintWallpaper, type Time } from "./wallpaper";

const SNAP = { duration: 0 };
const SPRING = { type: "spring" as const, stiffness: 300, damping: 30 };

/** Local ink, accent and glass for the desk's current Scene. */
function frameVars(id: DeskScene): CSSProperties {
  const s = SCENE_BY_ID[id as SceneId];
  const light = s.ink === "light";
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
    "--glass-fb": light ? "rgb(16 18 22 / 0.5)" : "rgb(250 247 240 / 0.62)",
  } as CSSProperties;
}

/* ---------- Wallpaper ---------- */

/** A photo when there is one, otherwise the painting (until it's ready, its colours). */
function useWall(time: Time, photo: string | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (photo) return;
    return paintWallpaper(time, setUrl);
  }, [time, photo]);
  return photo ?? url;
}

function WallLayer({ src, time, graded }: { src: string | null; time: Time; graded?: boolean }) {
  return (
    <div className="absolute inset-0" style={{ background: WALL_FALLBACK[time] }}>
      {src && (
        <motion.img
          src={src}
          alt=""
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={graded ? { filter: "brightness(0.42) saturate(0.7) contrast(1.06)" } : undefined}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        />
      )}
      {/* A photo without a night version gets a dusk grade. */}
      {graded && <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_10_24/0.55),rgb(10_16_36/0.2)_55%,rgb(4_6_14/0.45))]" />}
    </div>
  );
}

function Wallpaper({ scene, photos, reduced }: { scene: DeskScene; photos: Partial<Record<SceneId, string>>; reduced: boolean }) {
  const day = useWall("day", photos.desktop);
  const nightPhoto = photos.night;
  const night = useWall("night", nightPhoto ?? photos.desktop);
  return (
    <>
      <WallLayer src={day} time="day" />
      <motion.div className="absolute inset-0" initial={false} animate={{ opacity: scene === "night" ? 1 : 0 }} transition={reduced ? SNAP : { duration: 1.2, ease: [0.4, 0, 0.2, 1] }}>
        <WallLayer src={night} time="night" graded={!nightPhoto && !!photos.desktop} />
      </motion.div>
    </>
  );
}

/* ---------- Windows ---------- */

const THEME: Record<WinId, string> = { chrome: "theme-light", vscode: "theme-dark", discord: "theme-dark", spotify: "theme-dark" };
const Z: Record<WinId, number> = { chrome: 1, discord: 2, vscode: 3, spotify: 4 };

function TitleBar({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <header className="flex h-8 shrink-0 items-center" style={{ background: bg }}>
      {children}
      <CaptionButtons />
    </header>
  );
}

function Win({ id, step, reduced, children }: { id: WinId; step: Step; reduced: boolean; children: ReactNode }) {
  const b = WIN[id];
  const front = step.front === id;
  const spotify = id === "spotify";
  const open = !spotify || step.spotify;
  // Spotify grows out of its dock icon, as Windows opens a window from the taskbar.
  const [ix, iy] = appCenter(SPOTIFY_SLOT);
  const origin = spotify ? `${ix - b.x}px ${iy - b.y}px` : "50% 50%";
  return (
    <motion.section
      className={`sc-win app-window ${THEME[id]} @container/win absolute flex flex-col overflow-hidden ${front ? "is-front" : ""} ${spotify && step.hot ? "is-closehot" : ""}`}
      style={{ left: b.x, top: b.y, width: b.w, height: b.h, zIndex: Z[id], transformOrigin: origin }}
      initial={false}
      animate={open ? { opacity: 1, scale: 1 } : { opacity: 0, scale: step.click ? 0.95 : 0.86 }}
      transition={reduced ? SNAP : open ? { duration: 0.34, ease: [0.2, 0.8, 0.2, 1] } : { duration: 0.2, ease: [0.4, 0, 1, 1] }}
    >
      {children}
    </motion.section>
  );
}

function Windows({ step, reduced }: { step: Step; reduced: boolean }) {
  return (
    <>
      <Win id="chrome" step={step} reduced={reduced}>
        <TabBar title="The quiet desk" icon={<BrowserTabIcon />} />
        <div className="relative min-h-0 flex-1">
          <BrowserApp />
        </div>
      </Win>
      <Win id="discord" step={step} reduced={reduced}>
        <TitleBar bg="#1E1F22">
          <span className="flex items-center gap-2 pl-2.5">
            <AppIcon app="discord" size={16} onDark />
            <span className="text-[12px] text-[var(--w-ink-2)]">Discord</span>
          </span>
        </TitleBar>
        <div className="relative min-h-0 flex-1">
          <PartyApp />
        </div>
      </Win>
      <Win id="vscode" step={step} reduced={reduced}>
        <TitleBar bg="#1F1F1F">
          <VsCodeTitle />
        </TitleBar>
        <div className="relative min-h-0 flex-1">
          <VsCodeApp />
        </div>
      </Win>
      <Win id="spotify" step={step} reduced={reduced}>
        <TitleBar bg="#000000">
          <SpotifyTitle />
        </TitleBar>
        <div className="relative min-h-0 flex-1">
          <SpotifyApp />
        </div>
      </Win>
    </>
  );
}

/* ---------- Island ---------- */

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((k) => (
        <kbd key={k} className="grid h-[22px] min-w-[22px] place-items-center rounded-[8px] bg-[var(--chip)] px-1.5 font-sans text-[11.5px] font-semibold text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--ink-4)]">
          {k}
        </kbd>
      ))}
    </span>
  );
}

function Moment({ id }: { id: IslandMoment }) {
  switch (id) {
    case "code":
      return <IslandLive scene="code" />;
    case "music":
      return <IslandLive scene="chill" />;
    case "night":
      return <IslandLive scene="night" />;
    case "toNight":
      return (
        <span className="flex items-center gap-2.5 whitespace-nowrap">
          <WeatherMoon24Filled primaryFill="var(--accent)" style={{ width: 18, height: 18 }} />
          <span className="font-semibold text-[var(--ink)]">Night</span>
          <Keys keys={["Alt", "5"]} />
        </span>
      );
    case "toDesk":
      return (
        <span className="flex items-center gap-2.5 whitespace-nowrap">
          <StartGlyph size={16} />
          <span className="font-semibold text-[var(--ink)]">Your desktop</span>
          <Keys keys={["Alt", "0"]} />
        </span>
      );
  }
}

/**
 * Clear glass in both Scenes' tints, stacked: a Scene change crossfades only
 * the tint, so what sits on the glass never dims.
 */
function Skin({ scene, reduced }: { scene: DeskScene; reduced: boolean }) {
  return (
    <>
      <span className="demo-glass is-clear absolute inset-0 block rounded-[inherit]" style={frameVars("desktop")} />
      <motion.span
        className="demo-glass is-clear absolute inset-0 block rounded-[inherit]"
        style={frameVars("night")}
        initial={false}
        animate={{ opacity: scene === "night" ? 1 : 0 }}
        transition={reduced ? SNAP : { duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
      />
    </>
  );
}

/**
 * The Island: its box takes each moment's width at once and the glass inside
 * FLIPs from the old width (transform only), anchored at the top centre.
 * The moment's content crossfades on top.
 */
function Island({ step, reduced }: { step: Step; reduced: boolean }) {
  const w = ISLAND_W[step.island];
  return (
    <div className="absolute inset-x-0 top-[10px] z-20 flex justify-center">
      <div className="relative" style={{ width: w, height: 40 }}>
        <motion.span
          layout
          layoutDependency={step.island}
          transition={reduced ? SNAP : SPRING}
          className="absolute inset-0 block"
          style={{ borderRadius: 16, originY: 0 }}
        >
          <Skin scene={step.scene} reduced={reduced} />
        </motion.span>
        <AnimatePresence initial={false}>
          <motion.span
            key={`${step.island}-${step.scene}`}
            className="absolute inset-0 flex items-center justify-center overflow-hidden px-3.5 text-[13px]"
            style={frameVars(step.scene)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: reduced ? SNAP : { duration: 0.3, delay: 0.08 } }}
            exit={{ opacity: 0, y: -5, transition: { duration: reduced ? 0 : 0.15 } }}
          >
            <Moment id={step.island} />
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- Dock ---------- */

const RUNNING: WinId[] = ["chrome", "vscode", "discord"];
const FADE = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };

function Dock({ step, reduced }: { step: Step; reduced: boolean }) {
  const scene = step.scene;
  const night = scene === "night";
  const swap = reduced ? SNAP : { duration: 0.6 };
  return (
    <div className="absolute z-10" style={{ left: DOCK_X, top: DOCK_Y, width: DOCK_W, height: BAR, borderRadius: 16 }}>
      <Skin scene={scene} reduced={reduced} />
      <div className="absolute inset-0 flex items-center" style={{ ...frameVars(scene), gap: GAP, paddingInline: PAD }}>
        <span className="grid shrink-0 place-items-center" style={{ width: ICON, height: ICON }}>
          <StartGlyph size={26} />
        </span>
        <span className="h-7 w-px shrink-0 bg-[var(--ink-4)]" />
        {DOCK_APPS[scene].map((a, k) => {
          const d = step.hover < 0 ? 9 : Math.abs(k - step.hover);
          const scale = d === 0 ? 1.32 : d === 1 ? 1.12 : 1;
          const running = (RUNNING as string[]).includes(a) || (a === "spotify" && step.spotify);
          const front = step.front === a;
          const bounce = step.click && step.spotify && k === SPOTIFY_SLOT && !reduced;
          return (
            // Slots keep their place; a Scene that pins another app crossfades it in.
            <span key={k} className="relative grid shrink-0 place-items-center" style={{ width: ICON, height: ICON }}>
              <AnimatePresence initial={false}>
                <motion.span key={a} className="[grid-area:1/1]" {...FADE} transition={swap}>
                  <motion.span
                    className="block origin-bottom"
                    initial={false}
                    animate={{ scale, y: bounce ? [0, -12, 0, -3, 0] : 0 }}
                    transition={reduced ? SNAP : { scale: { type: "spring", stiffness: 320, damping: 22 }, y: { duration: 0.6, ease: "easeOut" } }}
                  >
                    <AppIcon app={a} size={40} onDark={night} />
                  </motion.span>
                </motion.span>
              </AnimatePresence>
              <motion.span
                className="absolute -bottom-[6px] left-1/2 -ml-[2px] h-1 w-1 rounded-full"
                style={{ background: front ? "var(--accent)" : "var(--ink-2)" }}
                initial={false}
                animate={{ opacity: running ? 1 : 0 }}
                transition={reduced ? SNAP : { duration: 0.25 }}
              />
            </span>
          );
        })}
        <span className="h-7 w-px shrink-0 bg-[var(--ink-4)]" />
        {DOCK_WIDGETS.map((w) => (
          <span key={w} className="widget-chip grid shrink-0 overflow-hidden rounded-[12px]" style={{ width: WIDGET_WIDTH[w], height: ICON }}>
            <AnimatePresence initial={false}>
              <motion.span key={scene} className="block [grid-area:1/1]" style={frameVars(scene)} {...FADE} transition={swap}>
                <Widget id={w} scene={scene} />
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Cursor ---------- */

function Cursor({ step, stepIndex, reduced }: { step: Step; stepIndex: number; reduced: boolean }) {
  const [x, y] = step.cursor;
  return (
    <>
      <motion.div
        className="pointer-events-none absolute left-0 top-0 z-30"
        initial={false}
        animate={{ x, y, scale: step.click ? [1, 0.86, 1] : 1 }}
        transition={reduced ? SNAP : { x: { duration: step.glide, ease: [0.45, 0, 0.2, 1] }, y: { duration: step.glide, ease: [0.45, 0, 0.2, 1] }, scale: { duration: 0.22 } }}
      >
        <svg width="24" height="24" viewBox="0 0 22 22" className="-translate-x-[3px] -translate-y-[2px] drop-shadow-[0_2px_3px_rgb(0_0_0/0.4)]">
          <path d="M3 2 L3 18 L7.5 14 L10.5 20.5 L13 19.4 L10 13 L16 13 Z" fill="#F7F5F0" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      </motion.div>
      {/* A soft ring where a click lands. */}
      {step.click && !reduced && (
        <motion.span
          key={stepIndex}
          className="pointer-events-none absolute z-30 block h-10 w-10 rounded-full border-2 border-[rgb(247_245_240/0.85)]"
          style={{ left: x - 20, top: y - 20 }}
          initial={{ opacity: 0.9, scale: 0.4 }}
          animate={{ opacity: 0, scale: 1.3 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      )}
    </>
  );
}

/* ---------- The desk ---------- */

export function Desk({ step, stepIndex, reduced, photos }: { step: Step; stepIndex: number; reduced: boolean; photos: Partial<Record<SceneId, string>> }) {
  return (
    <div className="sc-desk absolute left-0 top-0 overflow-hidden" style={{ width: VW, height: VH }}>
      <Wallpaper scene={step.scene} photos={photos} reduced={reduced} />
      <DesktopIcons className="absolute left-3 top-3" />
      <Windows step={step} reduced={reduced} />
      <Island step={step} reduced={reduced} />
      <Dock step={step} reduced={reduced} />
      <Cursor step={step} stepIndex={stepIndex} reduced={reduced} />
    </div>
  );
}

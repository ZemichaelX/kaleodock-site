"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useLayoutEffect, useRef, useState, type CSSProperties, type Dispatch, type RefObject } from "react";
import { Panel } from "@/components/sections/control/Panel";
import { dimness, warmth } from "@/components/sections/control/model";
import { DeskLayer, SCENE_APPS, Wallpaper, type Box, type WallSources } from "@/components/sections/showcase/deskKit";
import { toneClass, toneOf, toneVars } from "@/components/sections/teaser/tone";
import { ClockWidget, WeatherWidget } from "@/components/sections/teaser/widgets";
import { APP_LABELS, SCENE_BY_ID, wallpaperCss, type AppId, type SceneId } from "@/lib/scenes";
import { swatchSrc, wallFormat } from "@/lib/wallImages";
import { useTick } from "@/lib/state";
import { TourDeskWidget } from "./deskWidgets";
import { PHONE_APPS, TOUR_APPS, dockApps, type TourAction, type TourState, type TourWidget } from "./model";
import {
  CHIP_WIDTH,
  DockApp,
  SampleChip,
  DockGlyph,
  DockSep,
  EditButton,
  IslandMoment,
  MusicChip,
  PHONE_SLOT,
  RemoveBadge,
  SLOT,
  SNAP,
  SceneKeys,
  StatusButton,
  TimerChip,
  TourIsland,
  WallThumb,
  islandKey,
} from "./parts";
import { TourTray, widgetName } from "./TourTray";

/**
 * The tour's desk (round 14, Figma Try it desk 145:6264 and the rebuilt
 * Control Center and Edit desks 373:20353 to 373:20900). Laid out at the
 * frame's size: the Island at the top, the desk widget top left, the Scene keys
 * on the dock's left edge, the dock 18px off the bottom, Control Center and the
 * edit tray rising from it. A phone frame (under 640) gets the phone layout:
 * the S calendar, digit keys and a dock inside the desk (round 15, Figma
 * 146:6077): Start, two apps, the tray, the wallpaper and Edit, 7px from
 * each edge.
 */

const RISE = { type: "spring" as const, stiffness: 340, damping: 30, mass: 0.9 };
const DOCK_BOTTOM = 18;
const DOCK_H = 60;
const PHONE_DOCK_H = 56;
const ABOVE = 12;
const DOCK_SCALE = { S: 0.9, M: 1, L: 1.08 } as const;
/** The least room between the dock and the desk's sides: Figma's phone dock sits 7px in. */
const DOCK_MARGIN = { phone: 7, desk: 24 } as const;

/**
 * The dock's own width (its layout box, which the scale below leaves alone),
 * so a dock that grows past the desk (size L, apps and widgets added in Edit)
 * shrinks to fit inside it, as a full dock does in the app.
 */
function useNaturalWidth(ref: RefObject<HTMLElement | null>) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(el.offsetWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/** Chips that open a widget above them; the rest are just shown. */
const POPS: Partial<Record<TourWidget, () => React.ReactNode>> = { weather: () => <WeatherWidget />, clock: () => <ClockWidget /> };

/** Round 17: the Scene's own wallpaper, its 192 x 120 swatch (the dock's Wallpaper button). */
const thumbOf = (id: Exclude<SceneId, "desktop">) => swatchSrc(SCENE_BY_ID[id].image!, wallFormat());

function DockWidget({ w, s, dispatch, tile, reduced, index }: { w: TourWidget; s: TourState; dispatch: Dispatch<TourAction>; tile: boolean; reduced: boolean; index: number }) {
  const tick = useTick();
  const pop = POPS[w];
  const own = w === "music" || w === "timer";
  const label = w === "music" ? (s.music ? "Pause Low Tide Study" : "Play Low Tide Study") : w === "timer" ? (s.timerFrom === null ? "Start the focus timer" : "Stop the focus timer") : `Open ${widgetName(w)}`;
  const width = tile ? PHONE_SLOT : w === "music" ? 164 : w === "timer" ? 104 : (CHIP_WIDTH[w] ?? 96);
  const inner = w === "music" ? <MusicChip playing={s.music} tile={tile} /> : w === "timer" ? <TimerChip from={s.timerFrom} tile={tile} /> : <SampleChip id={w} />;
  const cls = `tt-chip kg block shrink-0 overflow-hidden ${tile ? "rounded-[12px]" : "rounded-full"}`;
  const style = { width, height: tile ? PHONE_SLOT : 40 };
  return (
    <motion.div
      className="relative shrink-0"
      initial={s.fresh.includes(`w:${w}`) && !reduced ? { opacity: 0, scale: 0.5 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
    >
      <span className={`relative block ${s.editing && !reduced ? "wiggle" : ""}`} style={s.editing ? { animationDelay: `${(index % 4) * -0.11}s` } : undefined}>
        {own || pop ? (
          <button
            type="button"
            data-demo={`w-${w}`}
            aria-label={label}
            aria-expanded={pop ? s.popover === w : undefined}
            onClick={() => (w === "music" ? dispatch({ type: "music" }) : w === "timer" ? dispatch({ type: "timer", tick }) : dispatch({ type: "popover", w }))}
            className={cls}
            style={style}
          >
            {inner}
          </button>
        ) : (
          <span className={cls} style={style}>
            {inner}
          </span>
        )}
        {s.editing && <RemoveBadge label={widgetName(w)} onClick={() => dispatch({ type: "removeWidget", w })} />}
      </span>
      <AnimatePresence>
        {pop && s.popover === w && (
          <motion.div
            key="pop"
            data-demo={`pop-${w}`}
            className="absolute left-1/2 z-30"
            style={{ bottom: 40 + 8 + ABOVE, x: "-50%", originY: 1 }}
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: SNAP } : { opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.16 } }}
            transition={reduced ? SNAP : RISE}
          >
            <div inert>{pop()}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ControlCenter({ s, dispatch, reduced, style, className = "" }: { s: TourState; dispatch: Dispatch<TourAction>; reduced: boolean; style: CSSProperties; className?: string }) {
  const firstRef = useRef<HTMLButtonElement>(null);
  return (
    <AnimatePresence>
      {s.cc && (
        <motion.div
          key="cc"
          data-demo="cc"
          role="dialog"
          aria-label="Control Center"
          className={`kg z-40 rounded-[20px] ${className}`}
          style={{ originX: 0.85, originY: 1, ...style }}
          initial={reduced ? false : { opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0, transition: SNAP } : { opacity: 0, y: 12, scale: 0.97, transition: { duration: 0.16 } }}
          transition={reduced ? SNAP : RISE}
          onKeyDown={(e) => {
            if (e.key === "Escape") dispatch({ type: "ccClose" });
          }}
        >
          <Panel s={s.ccs} dispatch={(a) => dispatch({ type: "ccAct", a })} firstRef={firstRef} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function TourStage({ box, s, dispatch, reduced, walls, wall }: { box: Box; s: TourState; dispatch: Dispatch<TourAction>; reduced: boolean; walls: WallSources; wall: Exclude<SceneId, "desktop"> }) {
  const phone = box.size === "sm";
  // With no Scene on, the desk wears the chapter's wallpaper (Code, or Night), and its tone and accent.
  const look: Exclude<SceneId, "desktop"> = s.scene === "desktop" ? wall : s.scene;
  const tone = toneOf(look);
  const onDark = tone === "dark";
  const own: AppId[] = s.scene === "desktop" || s.scene === "code" || s.scene === "night" ? TOUR_APPS : SCENE_APPS[s.scene].slice(0, 5);
  const base = phone ? (own === TOUR_APPS ? PHONE_APPS : own.slice(0, PHONE_APPS.length)) : own;
  const apps = dockApps(s, base.length, base);
  const slot = phone ? PHONE_SLOT : SLOT;
  const dockH = phone ? PHONE_DOCK_H : DOCK_H;
  const above = DOCK_BOTTOM + dockH + ABOVE;
  // On a phone the dock has no widgets (Figma 146:6077: they live in Control Center there).
  const widgets = phone ? [] : s.widgets;
  const thumb = (id: SceneId) => thumbOf(id === "desktop" ? wall : id);
  const dockRef = useRef<HTMLDivElement>(null);
  const natural = useNaturalWidth(dockRef);
  const room = box.w - 2 * (phone ? DOCK_MARGIN.phone : DOCK_MARGIN.desk);
  const dockScale = natural > 0 ? Math.min(DOCK_SCALE[s.dockSize], room / natural) : DOCK_SCALE[s.dockSize];
  // The dock scales about its centre: how far its scaled edges sit inside its layout box, for
  // the keys on its left edge and Control Center on its right (none on a phone, where both are centred).
  const inset = phone || !natural ? 0 : (natural * (1 - dockScale)) / 2;

  return (
    <DeskLayer box={box} style={{ ...toneVars(look, tone) }}>
      <div className={`${toneClass(tone)} absolute inset-0`} data-glass={s.glass}>
        {/* The desktop itself: a click on the wallpaper closes what's open, as on Windows. */}
        <div className="absolute inset-0" onPointerDown={() => dispatch({ type: "closeAll" })}>
          <Wallpaper scene={look} srcs={walls} reduced={reduced} />
        </div>

        <TourDeskWidget scene={s.scene} phone={phone} reduced={reduced} />

        <div className="absolute inset-x-0 z-30 flex justify-center" style={{ top: phone ? 16 : 24 }}>
          <TourIsland k={islandKey(s)} reduced={reduced}>
            <IslandMoment k={islandKey(s)} s={s} dispatch={dispatch} />
          </TourIsland>
        </div>

        <TourTray s={s} dispatch={dispatch} apps={apps} width={phone ? box.w - 16 : Math.min(1074, box.w - 32)} phone={phone} reduced={reduced} bottom={above} thumb={thumb} />

        {/* The keys sit on the dock's left edge; on a phone both are centred, 12px apart, the dock inside the desk (Figma 146:6077). */}
        <div className={`absolute inset-x-0 z-30 flex ${phone ? "flex-col items-center gap-3" : "justify-center"}`} style={{ bottom: DOCK_BOTTOM }}>
          <div className={phone ? "contents" : "relative flex flex-col items-start gap-3.5"}>
            <AnimatePresence initial={false}>
              {s.keys && (
                <motion.div
                  key="keys"
                  initial={reduced ? false : { opacity: 0, y: 8, x: inset }}
                  animate={{ opacity: 1, y: 0, x: inset }}
                  exit={{ opacity: 0, y: 6, transition: { duration: reduced ? 0 : 0.18 } }}
                  transition={{ duration: reduced ? 0 : 0.3 }}
                >
                  <SceneKeys s={s} dispatch={dispatch} phone={phone} reduced={reduced} />
                </motion.div>
              )}
            </AnimatePresence>

            <div className={phone ? "relative w-max" : "relative"}>
              <motion.div
                ref={dockRef}
                role="toolbar"
                aria-label="Dock"
                data-demo="dock"
                className={`tt-dock kg flex items-center gap-1.5 ${phone ? "rounded-[22px] py-2 pl-2.5 pr-2" : "rounded-[24px] px-2.5 py-2"}`}
                style={{ height: dockH, originY: 1 }}
                animate={{ scale: dockScale }}
                transition={reduced ? SNAP : RISE}
              >
                <DockGlyph kind="start" size={slot} />
                {!phone && <DockGlyph kind="search" size={slot} />}
                {apps.map((a, i) => (
                  <DockApp
                    key={a}
                    app={a}
                    size={slot}
                    reduced={reduced}
                    onDark={onDark}
                    index={i}
                    wiggle={s.editing}
                    enter={s.fresh.includes(a)}
                    onOpen={() => dispatch({ type: "launch", app: a })}
                    badge={s.editing ? <RemoveBadge label={APP_LABELS[a]} onClick={() => dispatch({ type: "toggleApp", app: a, inDock: true })} /> : undefined}
                  />
                ))}
                {widgets.length > 0 && <DockSep />}
                {widgets.map((w, i) => (
                  <DockWidget key={w} w={w} s={s} dispatch={dispatch} tile={phone} reduced={reduced} index={i} />
                ))}
                <DockSep />
                <StatusButton s={s} dispatch={dispatch} phone={phone} />
                <DockSep />
                <WallThumb src={thumbOf(look)} bg={wallpaperCss(SCENE_BY_ID[look], "blur")} />
                <EditButton on={s.editing} onClick={() => dispatch({ type: "edit" })} phone={phone} />
              </motion.div>

              {/* Control Center rises from the status glyphs, on the dock's right edge. */}
              {!phone && <ControlCenter s={s} dispatch={dispatch} reduced={reduced} className="absolute" style={{ right: inset, bottom: dockH + ABOVE, width: 340 }} />}
            </div>
          </div>
        </div>

        {phone && (
          <div className="pointer-events-none absolute inset-x-0 z-40 flex justify-center" style={{ bottom: above }}>
            <div className="pointer-events-auto">
              <ControlCenter s={s} dispatch={dispatch} reduced={reduced} style={{ width: Math.min(342, box.w - 16) }} />
            </div>
          </div>
        )}

        {/* Night light and brightness act on the whole screen, as plain overlays. */}
        <span className="pointer-events-none absolute inset-0 z-50 block bg-[#FF9440] transition-opacity duration-300" style={{ opacity: warmth(s.ccs) }} aria-hidden />
        <span className="pointer-events-none absolute inset-0 z-50 block bg-[#08090B] transition-opacity duration-300" style={{ opacity: dimness(s.ccs) }} aria-hidden />
      </div>
    </DeskLayer>
  );
}

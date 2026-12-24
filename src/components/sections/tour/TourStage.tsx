"use client";

import { POPOVER_GAP } from "@/lib/trayHeight";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type ReactNode, type RefObject } from "react";
import { BatteryTileGroup } from "@/components/dock/SystemTiles";
import { DockFace, DockFaceChip, fitFull } from "@/components/dock/DockFace";
import { Panel } from "@/components/sections/control/Panel";
import { dimness, warmth } from "@/components/sections/control/model";
import { CCStateOverride } from "@/components/sections/control/store";
import { DeskLayer, SCENE_APPS, Wallpaper, type Box, type WallSources } from "@/components/sections/showcase/deskKit";
import { toneClass, toneOf, toneVars, type Tone } from "@/components/sections/teaser/tone";
import { legUnder } from "@/lib/deskLegibility";
import { ClockWidget, WeatherWidget } from "@/components/sections/teaser/widgets";
import { DOCK_SIZES, type DockItem } from "@/lib/dockSetup";
import { APP_LABELS, SCENE_BY_ID, type AppId, type SceneId, type WidgetId } from "@/lib/scenes";
import { swatchSrc, wallFormat } from "@/lib/wallImages";
import { useTick } from "@/lib/state";
import { TourDeskWidget } from "./deskWidgets";
import { PHONE_APPS, TOUR_APPS, dockApps, type TourAction, type TourState, type TourWidget } from "./model";
import { DockApp, EditButton, IslandMoment, MusicChip, RemoveBadge, SNAP, SceneKeys, StatusCover, TimerChip, TourIsland, islandKey } from "./parts";
import { DockMenu, TourTray, widgetName } from "./TourTray";

/**
 * The tour's desk (round 14, Figma Try it desk 145:6264 and the rebuilt
 * Control Center and Edit desks 373:20353 to 373:20900). Laid out at the
 * frame's size: the Island at the top, the desk widget top left, the Scene keys
 * on the dock's left edge, the dock 18px off the bottom, Control Center and the
 * edit tray rising from it. A phone frame (under 640) gets the phone layout:
 * the S calendar, digit keys and a dock inside the desk, 7px from each edge.
 *
 * Round 24b (C): the dock is the hero's (dock/DockFace), laid out for the desk's
 * width as the hero lays itself out for a screen that wide, in the tour's Size and
 * Style, with the tour's apps and widgets. Nothing the visitor adds drops out of it:
 * the tiles and labels collapse first, then the whole dock scales down to fit the desk
 * (fitFull, keep), as the tour's dock always did. Its live pieces are the tour's: the apps
 * launch into the Island, the song and the focus timer are the tour's own, the round
 * tray tiles show the tour's quick settings and open its Control Center, and Edit
 * opens its tray. On a phone the hero's dock has no tray, so the tour's keeps the
 * battery tile, the one that opens quick settings.
 */

const RISE = { type: "spring" as const, stiffness: 340, damping: 30, mass: 0.9 };
const DOCK_BOTTOM = 18;
const ABOVE = POPOVER_GAP;
/** Figma's phone dock sits 7px in from the desk's sides (the hero's rules otherwise). */
const PHONE_INSET = 7;
/** The tour's battery tile on a phone, with its separator, in the dock's tray group. */
const PHONE_TRAY = 40 + 6 + 1 + 6;
/** The tour's widgets as the hero's: its own song and timer take the Now playing and Focus timer chips' places. */
const asWidget = (w: TourWidget): WidgetId => (w === "music" ? "nowplaying" : w === "timer" ? "pomodoro" : w);
const asTour = (id: WidgetId): TourWidget => (id === "nowplaying" ? "music" : id === "pomodoro" ? "timer" : id);

/** Chips that open a widget above them; the rest are just shown. */
const POPS: Partial<Record<TourWidget, () => React.ReactNode>> = { weather: () => <WeatherWidget />, clock: () => <ClockWidget /> };

/** Round 17: the Scene's own wallpaper, its 192 x 120 swatch (the dock's Wallpaper button). */
const thumbOf = (id: SceneId) => swatchSrc(SCENE_BY_ID[id].image!, wallFormat());

/** A widget in the dock: the hero's chip (DockFaceChip); the song, the timer and the chips that open a widget are buttons. */
function DockWidget({ w, s, dispatch, chip, slim, scene, size, reduced, index }: { w: TourWidget; s: TourState; dispatch: Dispatch<TourAction>; chip: ReactNode; slim: boolean; scene: SceneId; size: (typeof DOCK_SIZES)["M"]; reduced: boolean; index: number }) {
  const tick = useTick();
  const pop = POPS[w];
  const own = w === "music" || w === "timer";
  const label = w === "music" ? (s.music ? "Pause Low Tide Study" : "Play Low Tide Study") : w === "timer" ? (s.timerFrom === null ? "Start the focus timer" : "Stop the focus timer") : `Open ${widgetName(w)}`;
  const face = own ? (
    <DockFaceChip id={asWidget(w)} scene={scene} m={size} slim={slim}>
      {w === "music" ? <MusicChip playing={s.music} compact={slim} /> : <TimerChip from={s.timerFrom} />}
    </DockFaceChip>
  ) : (
    chip
  );
  return (
    <motion.div
      className="relative shrink-0 self-center"
      initial={s.fresh.includes(`w:${w}`) && !reduced ? { opacity: 0, scale: 0.5 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
    >
      <span className={`relative block ${s.editing && !reduced ? "wiggle is-wide" : ""}`} style={s.editing ? { animationDelay: `${(index % 4) * -0.11}s` } : undefined}>
        {own || pop ? (
          <button
            type="button"
            data-demo={`w-${w}`}
            aria-label={label}
            aria-expanded={pop ? s.popover === w : undefined}
            onClick={() => (w === "music" ? dispatch({ type: "music" }) : w === "timer" ? dispatch({ type: "timer", tick }) : dispatch({ type: "popover", w }))}
            className="tt-chip block rounded-[20px]"
          >
            {face}
          </button>
        ) : (
          face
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

/* ---------- Round 32 (owner): the dock and keys' protection through a Scene change ----------
   The desk's wallpaper crossfades for 0.7 s (deskKit Wallpaper), and the picture behind the dock
   and the keys is a dissolve of the two: a mixed patch. While it runs they take the stronger
   protection of the two wallpapers: the guard (glass/guard, the one protection system) if their
   tones differ or either one needs it where the dock sits. The guard and the dissolve's tone land
   in the same commit as the key: Light if either side is light (the Light guard holds dark ink
   over dark content too; the Dark guard does not hold over light), so no frame shows a tone
   without its guard, and none waits on a timer while the compositor runs the fade (a 60 ms step
   landed late on a busy page, the Dark guard still on over a lightening desk: 3.82:1). The new
   Scene's tone comes once its wallpaper is whole (0.7 s and a margin). The guard leaves last,
   and stays where the new wallpaper needs it at rest (the Desktop's petals under the dock, which
   has no tour crop of its own). What each wallpaper needs at rest is read from its file
   (deskLegibility.ts) once it settles; unknown counts as needing it. */
const GUARD_MS = 60;
const XF_MS = 800;
type Protection = { tone: Tone; guard: boolean };

function useDeskProtection(scene: SceneId, root: RefObject<HTMLDivElement | null>, reduced: boolean, solid: boolean, size: string): Protection {
  const [p, setP] = useState<Protection>(() => ({ tone: toneOf(scene), guard: false }));
  const shown = useRef(p);
  useEffect(() => {
    shown.current = p;
  }, [p]);
  const need = useRef<Partial<Record<SceneId, boolean>>>({});
  const prev = useRef(scene);
  const busy = useRef(false);

  // A new size is a new crop: read again.
  useEffect(() => {
    need.current = {};
  }, [size]);

  // At rest: what the Scene's wallpaper needs under the dock and keys.
  useEffect(() => {
    let off = false;
    const read = async () => {
      const el = root.current;
      const layers = el?.querySelectorAll("[data-xfade-wall] > *");
      const img = layers?.length === 1 ? layers[0].querySelector("img") : null;
      if (!el || !img) return;
      if (!img.complete) await img.decode().catch(() => {});
      const boxes = [...el.querySelectorAll(".kd-face, [data-desk-keys]")].map((b) => b.getBoundingClientRect());
      const leg = await legUnder(img, boxes);
      if (off || !leg || prev.current !== scene) return;
      const n = leg.mixed || leg.ink !== (toneOf(scene) === "dark" ? "light" : "dark");
      need.current[scene] = n;
      if (!busy.current) setP((cur) => (cur.guard === n && cur.tone === toneOf(scene) ? cur : { tone: toneOf(scene), guard: n && !solid }));
    };
    const t = window.setTimeout(read, (reduced ? 0 : XF_MS) + 120);
    return () => {
      off = true;
      window.clearTimeout(t);
    };
  }, [scene, size, reduced, solid, root]);

  // A Scene change: protection first, the tone after it, the protection last.
  useEffect(() => {
    const from = prev.current;
    prev.current = scene;
    if (from === scene) return;
    const tB = toneOf(scene);
    const nB = need.current[scene];
    if (reduced || solid) {
      busy.current = false;
      setP({ tone: tB, guard: !solid && (nB ?? false) });
      return;
    }
    const tA = toneOf(from);
    if (tA === tB && !(need.current[from] ?? false) && nB === false && !shown.current.guard) {
      setP({ tone: tB, guard: false });
      return;
    }
    busy.current = true;
    const mid: Tone = (shown.current.guard && shown.current.tone === "light") || tA === "light" || tB === "light" ? "light" : "dark";
    setP({ tone: mid, guard: true });
    const timers = [
      window.setTimeout(() => setP({ tone: tB, guard: true }), XF_MS),
      window.setTimeout(() => {
        busy.current = false;
        setP({ tone: tB, guard: need.current[scene] ?? true });
      }, XF_MS + GUARD_MS),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [scene, reduced, solid]);

  return solid ? { tone: toneOf(scene), guard: false } : p;
}

export function TourStage({ box, s, dispatch, reduced, walls }: { box: Box; s: TourState; dispatch: Dispatch<TourAction>; reduced: boolean; walls: WallSources }) {
  const phone = box.size === "sm";
  // With no Scene on, the desk wears the chapter's wallpaper (Code, or Night), and its tone and accent.
  // Round 32 (owner): every Scene shows its own wallpaper on this desk, the Desktop too (Four
  // petals, its tone and accent), not the chapter's (Code cubes in the Scenes chapter).
  const look: SceneId = s.scene;
  const tone = toneOf(look);
  const own: AppId[] = s.scene === "desktop" || s.scene === "code" || s.scene === "night" ? TOUR_APPS : SCENE_APPS[s.scene].slice(0, 5);
  const base = phone ? (own === TOUR_APPS ? PHONE_APPS : own.slice(0, PHONE_APPS.length)) : own;
  const apps = dockApps(s, base.length, base);
  const m = DOCK_SIZES[s.dockSize];
  // On a phone the dock has no widgets (the hero's phone dock; Figma 146:6077: they live in Control Center there).
  const items: DockItem[] = [...apps.map((id) => ({ k: "app" as const, id })), ...(phone ? [] : s.widgets.map((w) => ({ k: "widget" as const, id: asWidget(w) })))];
  const [menuX, setMenuX] = useState(0);
  const inset = phone ? PHONE_INSET : undefined;
  const trayExtra = phone ? PHONE_TRAY * m.zoom : 0;
  // The same fit the face makes, for where the keys and Control Center sit.
  const fit = fitFull({ items, width: box.w, m, scene: s.scene, inset, trayExtra, keep: true });
  const above = DOCK_BOTTOM + Math.round(m.bar * fit.scale) + ABOVE;
  const deskRef = useRef<HTMLDivElement>(null);
  const prot = useDeskProtection(look, deskRef, reduced, s.glass === "solid", `${box.w}x${box.h}`);
  const ink = s.glass === "solid" || prot.tone === "dark" ? "light" : "dark";
  const thumb = (id: SceneId) => thumbOf(id);

  return (
    <DeskLayer box={box} style={{ ...toneVars(look, tone) }}>
      <div ref={deskRef} className={`${toneClass(tone)} absolute inset-0`} data-glass={s.glass}>
        {/* The desktop itself: a click on the wallpaper closes what's open, as on Windows. */}
        <div className="absolute inset-0" onPointerDown={() => dispatch({ type: "closeAll" })}>
          <Wallpaper scene={look} srcs={walls} reduced={reduced} />
        </div>

        {/* 2026-12-22: the desk widget takes the dock and keys' protection through a Scene change. In
            the desk's tone it put the new Scene's ink on the old wallpaper while that was still most
            of the picture (Night to Desktop at 25%: the calendar's "SAT" at 1.73:1, 1920 light). The
            contrast check had not seen it: its clock let every Framer fade end in its first frame. */}
        <div data-desk-widget className={`${toneClass(prot.tone)} ${prot.guard ? "is-guarded" : ""}`} style={toneVars(look, prot.tone)}>
          <TourDeskWidget scene={s.scene} phone={phone} reduced={reduced} />
        </div>

        {/* The Island too (2026-12-22: Code to Desktop at 25%, "Mara Ilse" at 3.18:1 in the desk's new tone). */}
        <div data-desk-island className={`absolute inset-x-0 z-30 flex justify-center ${toneClass(prot.tone)} ${prot.guard ? "is-guarded" : ""}`} style={{ top: phone ? 16 : 24, ...toneVars(look, prot.tone) }}>
          <TourIsland k={islandKey(s)} reduced={reduced}>
            <IslandMoment k={islandKey(s)} s={s} dispatch={dispatch} />
          </TourIsland>
        </div>

        <TourTray s={s} dispatch={dispatch} apps={apps} width={phone ? box.w - 16 : Math.min(1074, box.w - 32)} phone={phone} reduced={reduced} bottom={above} thumb={thumb} look={look} />

        {/* Where the pointer was, as the app anchors its dock menu (Anchor::Pointer), kept inside the desk. */}
        <DockMenu s={s} dispatch={dispatch} bottom={above} left={Math.max(8, Math.min(box.w - 256, menuX - 20))} look={look} reduced={reduced} />

        <CCStateOverride.Provider value={s.ccs}>
          {/* A right-click on the dock opens its menu, as in the app (the tour's edit chapter does it on Start). */}
          <div
            data-demo="dock"
            className="contents"
            onContextMenu={(e) => {
              e.preventDefault();
              if (s.editing) return;
              setMenuX(e.clientX - (deskRef.current?.getBoundingClientRect().left ?? 0));
              dispatch({ type: "menu", open: true });
            }}
          >
          <DockFace
            scene={s.scene}
            width={box.w}
            ink={ink}
            items={items}
            size={s.dockSize}
            glass={s.glass}
            bottom={DOCK_BOTTOM}
            inset={inset}
            trayExtra={trayExtra}
            keep
            still={false}
            className={`z-30 ${prot.guard ? "is-guarded" : ""}`}
            style={toneVars(look, prot.tone)}
            thumb={thumbOf(look)}
            renderApp={(a, i, face) => (
              <DockApp
                key={a}
                app={a}
                size={m.icon}
                reduced={reduced}
                index={i}
                wiggle={s.editing}
                enter={s.fresh.includes(a)}
                onOpen={() => dispatch({ type: "launch", app: a })}
                badge={s.editing ? <RemoveBadge label={APP_LABELS[a]} onClick={() => dispatch({ type: "toggleApp", app: a, inDock: true })} /> : undefined}
              >
                {face}
              </DockApp>
            )}
            renderWidget={(id, chip, i) => (
              <DockWidget key={id} w={asTour(id)} s={s} dispatch={dispatch} chip={chip} slim={fit.widgets[i]?.slim ?? false} scene={s.scene} size={m} reduced={reduced} index={i} />
            )}
            trayParts={phone ? <BatteryTileGroup layout="icon" edge="bottom" style="liquid" reduced={reduced} still /> : undefined}
            trayCover={<StatusCover s={s} dispatch={dispatch} />}
            edit={<EditButton on={s.editing} onClick={() => dispatch({ type: "edit" })} phone={phone} />}
          />
          </div>
        </CCStateOverride.Provider>

        {/* The keys sit on the dock's left edge, above it; on a phone they are centred (Figma 146:6077). */}
        <AnimatePresence initial={false}>
          {s.keys && (
            <motion.div
              key="keys"
              data-desk-keys
              className={`absolute z-30 ${toneClass(prot.tone)} ${prot.guard ? "is-guarded" : ""} ${phone ? "inset-x-0 flex justify-center" : ""}`}
              style={{ ...toneVars(look, prot.tone), ...(phone ? { bottom: above } : { bottom: above + 2, left: fit.inset }) }}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6, transition: { duration: reduced ? 0 : 0.18 } }}
              transition={{ duration: reduced ? 0 : 0.3 }}
            >
              <SceneKeys s={s} dispatch={dispatch} phone={phone} reduced={reduced} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Control Center rises from the tray, on the dock's right edge. */}
        {!phone && <ControlCenter s={s} dispatch={dispatch} reduced={reduced} className="absolute" style={{ right: fit.inset, bottom: above, width: 340 }} />}

        {phone && (
          <div className="pointer-events-none absolute inset-x-0 z-40 flex justify-center" style={{ bottom: above }}>
            <div className="pointer-events-auto">
              <ControlCenter s={s} dispatch={dispatch} reduced={reduced} style={{ width: Math.min(342, box.w - 16) }} />
            </div>
          </div>
        )}

        {/* Warm screen and brightness act on the whole screen, as plain overlays. */}
        <span className="pointer-events-none absolute inset-0 z-50 block bg-[#FF9440] transition-opacity duration-300" style={{ opacity: warmth(s.ccs) }} aria-hidden />
        <span className="pointer-events-none absolute inset-0 z-50 block bg-[#08090B] transition-opacity duration-300" style={{ opacity: dimness(s.ccs) }} aria-hidden />
      </div>
    </DeskLayer>
  );
}

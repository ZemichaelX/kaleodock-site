"use client";

import {
  Airplane20Regular,
  Battery820Regular,
  BatterySaver20Regular,
  CalendarClock20Regular,
  Checkmark16Regular,
  Edit16Regular,
  Pause16Filled,
  Play16Filled,
  Subtract12Filled,
  WeatherMoon20Filled,
  Wifi120Regular,
  WifiOff20Regular,
} from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState, type Dispatch, type ReactNode } from "react";
import { IslandLive } from "@/components/hero/Island";
import { AlbumArt, Ring, WIDGET_WIDTH, Waveform, Widget, fmt } from "@/components/hero/widgets";
import { AppIcon, StartGlyph } from "@/components/icons";
import { Panel, volumeGlyph } from "@/components/sections/control/Panel";
import { dimness, warmth } from "@/components/sections/control/model";
import { WIDGET_NAMES, WidgetCard, WidgetTile } from "@/components/widgets/Widgets";
import { APP_LABELS, SCENES, SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import { SECTION_WALL } from "@/lib/sectionWalls";
import { useNow, useTick } from "@/lib/state";
import { QUEUE } from "@/lib/widgetState";
import {
  BAR,
  DOCK_BOTTOM,
  DeskLayer,
  DeskWidgets,
  DockApp,
  DockGlyph,
  DockSep,
  DockSlot,
  GlassFill,
  ICON,
  IslandMorph,
  Keys,
  SCENE_APPS,
  SNAP,
  StageDock,
  Wallpaper,
  deskVars,
  onDark,
  type Box,
  type WallSources,
} from "../showcase/deskKit";
import { BASE_WIDGETS, TRAY_APPS, TRAY_WIDGETS, dockApps, type TourAction, type TourState, type TourWidget } from "./model";

const TRACK = 3;
const FOCUS_LEN = 25 * 60;
const RISE = { type: "spring" as const, stiffness: 340, damping: 30, mass: 0.9 };
const GAP_ABOVE_DOCK = 12;
const above = DOCK_BOTTOM + BAR + GAP_ABOVE_DOCK;

const widgetName = (w: TourWidget) => (w === "music" ? "Music" : w === "timer" ? "Focus timer" : WIDGET_NAMES[w]);
const chipW = (w: TourWidget) => (w === "music" ? 176 : w === "timer" ? 122 : WIDGET_WIDTH[w]);
const chipsW = (ws: TourWidget[]) => ws.reduce((n, w) => n + chipW(w) + 6, 0);
/** The wide dock's width without its apps and widgets: padding, Start, separators, status and Edit / Done. */
const DOCK_FIXED = 290;

/* ---------- The Island's moments ---------- */

const STRONG = "font-semibold text-[var(--ink)] tabular-nums";
const SOFT = "text-[var(--ink-2)] tabular-nums";

function Sep() {
  return <span className="h-3.5 w-px shrink-0 bg-[var(--ink-4)]" aria-hidden />;
}

function useFocusLeft(from: number | null) {
  const tick = useTick();
  const elapsed = from === null ? 0 : Math.max(0, tick - from);
  const left = Math.max(0, FOCUS_LEN - elapsed);
  return { left, progress: 1 - left / FOCUS_LEN };
}

function FocusMoment({ from, compact }: { from: number | null; compact: boolean }) {
  const f = useFocusLeft(from);
  return (
    <span className="flex items-center gap-2.5">
      <Ring progress={f.progress} size={20} stroke={2.6} />
      <span className={STRONG}>Focus {fmt(f.left)}</span>
      {!compact && (
        <>
          <Sep />
          <span className={SOFT}>Notifications held</span>
        </>
      )}
    </span>
  );
}

function MusicMoment({ compact }: { compact: boolean }) {
  const t = QUEUE[TRACK];
  return (
    <span className="flex items-center gap-2.5">
      <AlbumArt track={TRACK} size={22} radius={8} />
      <span className={STRONG}>{t.title}</span>
      {!compact && <span className={SOFT}>{t.artist}</span>}
      <Waveform bars={9} height={14} />
    </span>
  );
}

function NoteMoment({ onSnooze, compact }: { onSnooze: () => void; compact: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <CalendarClock20Regular style={{ width: 18, height: 18, color: "var(--accent)" }} />
      <span className={STRONG}>Design review in 5 min</span>
      {!compact && <span className={SOFT}>Room 2.14</span>}
      <button type="button" data-demo="snooze" onClick={onSnooze} className="dm-chip-btn -mr-1.5 h-7 rounded-[8px] px-2.5 text-[12px] font-semibold">
        Snooze
      </button>
    </span>
  );
}

function IdleMoment() {
  const now = useNow();
  return (
    <span className="flex items-center gap-2.5">
      <StartGlyph size={16} />
      <span className={STRONG}>{now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : " "}</span>
      <Sep />
      <span className={SOFT}>{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : " "}</span>
    </span>
  );
}

function Hello({ scene }: { scene: SceneId }) {
  const s = SCENE_BY_ID[scene];
  return (
    <span className="flex items-center gap-2.5">
      {scene === "desktop" ? <StartGlyph size={16} /> : <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
      <span className="font-semibold text-[var(--ink)]">{s.name}</span>
      <Keys keys={["Alt", String(s.key)]} />
    </span>
  );
}

export function islandKey(s: TourState) {
  if (s.hello) return `hello:${s.scene}`;
  if (s.moment !== "idle") return s.moment;
  return `live:${s.scene}`;
}

/* ---------- Dock widgets: buttons with the widget inside ---------- */

function MusicChip({ playing, tile }: { playing: boolean; tile: boolean }) {
  const t = QUEUE[TRACK];
  if (tile) {
    return (
      <span className="relative block overflow-hidden rounded-[12px]" style={{ width: ICON, height: ICON }}>
        <AlbumArt track={TRACK} size={ICON} radius={12} />
        <span className="absolute inset-0 grid place-items-center bg-[rgb(14_16_19/0.35)] text-[#F4F1EA]">
          {playing ? <Pause16Filled style={{ width: 14, height: 14 }} /> : <Play16Filled style={{ width: 14, height: 14 }} />}
        </span>
      </span>
    );
  }
  return (
    <span className="flex h-full w-full items-center gap-2.5 px-2 text-left">
      <span className="relative shrink-0">
        <AlbumArt track={TRACK} size={32} radius={8} />
        <span className="absolute inset-0 grid place-items-center rounded-[8px] bg-[rgb(14_16_19/0.4)] text-[#F4F1EA]">
          {playing ? <Pause16Filled style={{ width: 12, height: 12 }} /> : <Play16Filled style={{ width: 12, height: 12 }} />}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-semibold leading-[15px] text-[var(--ink)]">{t.title}</span>
        <span className="block truncate text-[10.5px] font-medium leading-[13px] text-[var(--ink-2)]">{playing ? t.artist : "Paused"}</span>
      </span>
    </span>
  );
}

function TimerChip({ from, tile }: { from: number | null; tile: boolean }) {
  const f = useFocusLeft(from);
  const on = from !== null;
  if (tile) {
    return (
      <span className="relative grid place-items-center rounded-[12px] bg-[var(--chip)]" style={{ width: ICON, height: ICON }}>
        <Ring progress={f.progress} size={36} stroke={3} />
        <span className="absolute text-[10.5px] font-semibold tabular-nums text-[var(--ink)]">{fmt(f.left).slice(0, 2)}</span>
      </span>
    );
  }
  return (
    <span className="flex h-full w-full items-center gap-2 px-2.5 text-left">
      <span className="relative grid place-items-center">
        <Ring progress={f.progress} size={30} stroke={3} />
        <span className="absolute text-[var(--ink)]">{on ? <Pause16Filled style={{ width: 11, height: 11 }} /> : <Play16Filled style={{ width: 11, height: 11 }} />}</span>
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[16px] font-medium leading-[18px] tabular-nums text-[var(--ink)]">{fmt(f.left)}</span>
        <span className="block text-[10.5px] font-medium leading-[13px] text-[var(--ink-2)]">{on ? "Focus" : "Start focus"}</span>
      </span>
    </span>
  );
}

function RemoveBadge({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={`Remove ${label}`} onClick={onClick} className="remove-badge absolute -left-1 -top-1 z-20 grid place-items-center rounded-full">
      <Subtract12Filled style={{ width: 9, height: 9 }} />
    </button>
  );
}

function DockWidget({ w, s, dispatch, tile, reduced, index }: { w: TourWidget; s: TourState; dispatch: Dispatch<TourAction>; tile: boolean; reduced: boolean; index: number }) {
  const tick = useTick();
  const label =
    w === "music"
      ? s.music
        ? `Pause ${QUEUE[TRACK].title}`
        : `Play ${QUEUE[TRACK].title}`
      : w === "timer"
        ? s.timerFrom === null
          ? "Start the focus timer"
          : "Stop the focus timer"
        : `Open ${widgetName(w)}`;
  const onClick = () => (w === "music" ? dispatch({ type: "music" }) : w === "timer" ? dispatch({ type: "timer", tick }) : dispatch({ type: "popover", w }));
  const width = tile ? ICON : chipW(w);
  return (
    <DockSlot enter={s.fresh.includes(`w:${w}`)} reduced={reduced}>
      <span className={`relative block ${s.editing && !reduced ? "wiggle" : ""}`} style={s.editing ? { animationDelay: `${(index % 4) * -0.11}s` } : undefined}>
        <button
          type="button"
          data-demo={`w-${w}`}
          aria-label={label}
          aria-expanded={w !== "music" && w !== "timer" ? s.popover === w : undefined}
          onClick={onClick}
          className={`dm-widget block overflow-hidden rounded-[12px] ${tile ? "" : "widget-chip"}`}
          style={{ width, height: ICON }}
        >
          {w === "music" ? (
            <MusicChip playing={s.music} tile={tile} />
          ) : w === "timer" ? (
            <TimerChip from={s.timerFrom} tile={tile} />
          ) : tile ? (
            <WidgetTile id={w} size={ICON} still />
          ) : (
            <span className="block h-full w-full text-left">
              <Widget id={w} scene={s.scene} />
            </span>
          )}
        </button>
        {s.editing && <RemoveBadge label={widgetName(w)} onClick={() => dispatch({ type: "removeWidget", w })} />}
      </span>
      {/* The widget opens above the dock, centred on its chip. */}
      <AnimatePresence>
        {s.popover === w && w !== "music" && w !== "timer" && (
          <motion.div
            key="pop"
            data-demo={`pop-${w}`}
            className="absolute left-1/2 z-30"
            style={{ bottom: ICON + (BAR - ICON) / 2 + GAP_ABOVE_DOCK, width: 352, height: 176, marginLeft: -176, originY: 1 }}
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: SNAP } : { opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.16 } }}
            transition={reduced ? SNAP : RISE}
          >
            <div inert className="h-full w-full">
              <WidgetCard id={w} size="M" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </DockSlot>
  );
}

/* ---------- Status glyphs (Control Center) and Edit ---------- */

function StatusButton({ s, dispatch }: { s: TourState; dispatch: Dispatch<TourAction> }) {
  const c = s.ccs;
  const vol = volumeGlyph(c);
  const g = { width: 18, height: 18 };
  return (
    <DockSlot>
      <button
        type="button"
        data-demo="status"
        aria-expanded={s.cc}
        aria-label="Quick settings"
        onClick={() => dispatch({ type: "cc" })}
        className="cc-status relative grid h-10 rounded-[12px] text-[var(--ink)]"
        data-open={s.cc ? "" : undefined}
      >
        <span className="cc-status-bg absolute inset-0 block rounded-[12px]" aria-hidden />
        <span className="relative flex items-center gap-2 px-2.5" aria-hidden>
          {c.airplane ? <Airplane20Regular style={g} /> : c.wifi ? <Wifi120Regular style={g} /> : <WifiOff20Regular style={g} />}
          <vol.Icon style={g} />
          {c.saver ? <BatterySaver20Regular style={g} /> : <Battery820Regular style={g} />}
          {c.dnd && <WeatherMoon20Filled style={g} />}
        </span>
      </button>
    </DockSlot>
  );
}

function EditButton({ s, dispatch, wide }: { s: TourState; dispatch: Dispatch<TourAction>; wide: boolean }) {
  return (
    <DockSlot>
      <button
        type="button"
        data-demo="edit"
        aria-pressed={s.editing}
        aria-label={s.editing ? "Done editing the dock" : "Edit the dock"}
        onClick={() => dispatch({ type: "edit" })}
        className={`edit-btn flex h-10 items-center justify-center gap-1.5 rounded-[12px] text-[13px] font-semibold leading-none ${wide ? "px-3" : "w-10"} ${s.editing ? "is-on" : ""}`}
      >
        {s.editing ? <Checkmark16Regular style={{ width: 16, height: 16 }} /> : <Edit16Regular style={{ width: 16, height: 16 }} />}
        {wide && <span>{s.editing ? "Done" : "Edit"}</span>}
      </button>
    </DockSlot>
  );
}

/* ---------- Edit tray ---------- */

function Tray({ s, dispatch, apps, width, reduced }: { s: TourState; dispatch: Dispatch<TourAction>; apps: string[]; width: number; reduced: boolean }) {
  const label = "mt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-2)]";
  const tile = "dm-tile relative flex flex-col items-center justify-center gap-1.5 rounded-[8px] px-1";
  return (
    <div className="pointer-events-none absolute inset-x-0 z-30 flex justify-center" style={{ bottom: above }}>
      <AnimatePresence>
        {s.editing && (
          <motion.div
            key="tray"
            data-demo="tray"
            role="dialog"
            aria-label="Edit your dock"
            className="dm-glass pointer-events-auto relative rounded-[16px] p-4"
            style={{ width, originY: 1 }}
            initial={reduced ? false : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: SNAP } : { opacity: 0, y: 18, scale: 0.98, transition: { duration: 0.18 } }}
            transition={reduced ? SNAP : RISE}
          >
            <GlassFill scene={s.scene} reduced={reduced} strong />
            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-display text-[18px] font-medium leading-[22px] tracking-[-0.01em] text-[var(--ink)]">Edit your dock</p>
                  <p className="mt-0.5 text-[12.5px] leading-[17px] text-[var(--ink-2)]">Click an app or widget to add it, or to take it out. Each Scene keeps its own dock.</p>
                </div>
                <button type="button" data-demo="done" onClick={() => dispatch({ type: "edit" })} className="dm-done h-9 shrink-0 rounded-[12px] px-4 text-[13px] font-semibold">
                  Done
                </button>
              </div>
              <p className={label}>Apps</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TRAY_APPS.map((a) => {
                  const on = apps.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      data-demo={`tray-app-${a}`}
                      aria-pressed={on}
                      aria-label={`${APP_LABELS[a]}, ${on ? "in the dock" : "add to the dock"}`}
                      onClick={() => dispatch({ type: "toggleApp", app: a, inDock: on })}
                      className={`${tile} ${on ? "is-on" : ""}`}
                      style={{ width: 60, height: 64 }}
                    >
                      <AppIcon app={a} size={30} onDark={onDark(s.scene)} />
                      <span className="w-full truncate text-center text-[10.5px] font-medium leading-[13px] text-[var(--ink-2)]">{APP_LABELS[a]}</span>
                      {on && <Tick />}
                    </button>
                  );
                })}
              </div>
              <p className={label}>Widgets</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TRAY_WIDGETS.map((w) => {
                  const on = s.widgets.includes(w);
                  return (
                    <button
                      key={w}
                      type="button"
                      data-demo={`tray-widget-${w}`}
                      aria-pressed={on}
                      aria-label={`${widgetName(w)}, ${on ? "in the dock" : "add to the dock"}`}
                      onClick={() => dispatch({ type: "toggleWidget", w })}
                      className={`${tile} ${on ? "is-on" : ""}`}
                      style={{ width: 76, height: 64 }}
                    >
                      {w === "music" ? (
                        <AlbumArt track={TRACK} size={30} radius={8} />
                      ) : w === "timer" ? (
                        <span className="grid h-[30px] w-[30px] place-items-center">
                          <Ring progress={0.3} size={26} stroke={3} />
                        </span>
                      ) : (
                        <WidgetTile id={w} size={30} still />
                      )}
                      <span className="w-full truncate text-center text-[10.5px] font-medium leading-[13px] text-[var(--ink-2)]">{widgetName(w)}</span>
                      {on && <Tick />}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Tick() {
  return (
    <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]" aria-hidden>
      <Checkmark16Regular style={{ width: 10, height: 10 }} />
    </span>
  );
}

/* ---------- Scene keys on screen ---------- */

function SceneKeysHud({ s, dispatch, size, reduced }: { s: TourState; dispatch: Dispatch<TourAction>; size: Box["size"]; reduced: boolean }) {
  // Round 10 (owner): the same compact glass row as the hero's Scene keys
  // (Desktop | 1 to 7, a sliding accent pill, the key's name and Alt shortcut),
  // just above the desk's dock, so the wallpaper stays in view.
  const [peek, setPeek] = useState<SceneId | null>(null);
  const keys = [{ id: "desktop" as SceneId, key: 0, label: "Desktop", name: "Your desktop" }, ...SCENES.map((x) => ({ id: x.id, key: x.key, label: String(x.key), name: x.name }))];
  const shown = keys.find((k) => k.id === (peek ?? s.scene)) ?? keys[0];
  return (
    <AnimatePresence>
      {s.keys && (
        <motion.div
          key="keys"
          className="absolute inset-x-0 z-20 flex justify-center"
          style={{ bottom: DOCK_BOTTOM + BAR + 14 }}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2 } }}
          transition={{ duration: reduced ? 0 : 0.3 }}
        >
          <div className="dm-glass hk-keys relative flex h-10 items-center rounded-[12px]" style={{ borderRadius: 12 }}>
            <GlassFill scene={s.scene} reduced={reduced} />
            <div role="group" aria-label="Scenes" className="relative flex h-full items-center p-[3px]" onPointerLeave={() => setPeek(null)}>
              {keys.map((k, i) => {
                const on = s.scene === k.id;
                return (
                  <span key={k.id} className="contents">
                    {i === 1 && <span className="hc-seg-rule mx-[3px] h-4 w-px shrink-0" aria-hidden />}
                    <button
                      type="button"
                      data-demo={`skey-${k.key}`}
                      aria-pressed={on}
                      aria-label={`${k.name}, Alt + ${k.key}`}
                      onClick={() => dispatch({ type: "scene", id: k.id })}
                      onPointerEnter={() => setPeek(k.id)}
                      className={`hc-seg-key relative grid h-[34px] place-items-center rounded-[9px] text-[12.5px] font-semibold tabular-nums ${i === 0 ? "px-2.5" : "w-[32px]"} ${on ? "is-active" : ""}`}
                      style={on ? ({ "--accent": SCENE_BY_ID[k.id].accent, "--accent-ink": SCENE_BY_ID[k.id].accentInk } as React.CSSProperties) : undefined}
                    >
                      {on && <motion.span layoutId="tour-key-pill" className="hc-seg-pill absolute inset-0 rounded-[9px]" transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }} />}
                      <span className="relative">{k.label}</span>
                    </button>
                  </span>
                );
              })}
            </div>
            {size !== "sm" && <span className="hc-seg-hint relative flex w-[140px] items-center gap-1.5 whitespace-nowrap pl-1.5 pr-3 text-[12.5px]" aria-hidden>
              <span className="min-w-0 flex-1 truncate">{shown.name}</span>
              <span className="flex shrink-0 items-center gap-1">
                <kbd className="keycap hc-kbd">Alt</kbd>
                <kbd className="keycap hc-kbd">{shown.key}</kbd>
              </span>
            </span>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- The stage ---------- */

export function TourStage({ box, s, dispatch, reduced, walls }: { box: Box; s: TourState; dispatch: Dispatch<TourAction>; reduced: boolean; walls: WallSources }) {
  const { size } = box;
  // On a wide desk the widgets are chips. The Scene's own apps fill what's left, keeping room for one
  // more widget from the tray; past that the chips fold into square tiles so the dock never overflows.
  const room = size === "lg" ? Math.max(2, Math.min(5, Math.floor((box.w - 64 - DOCK_FIXED - chipsW(BASE_WIDGETS) - 108) / (ICON + 6)))) : size === "md" ? 4 : 2;
  const apps = dockApps(s, room, SCENE_APPS[s.scene]);
  const tiles = size !== "lg" || DOCK_FIXED + apps.length * (ICON + 6) + chipsW(s.widgets) > box.w - 32;
  const firstRef = useRef<HTMLButtonElement>(null);
  const compact = size === "sm";
  const trayW = Math.min(720, box.w - 32);

  const render = (k: string): ReactNode => {
    if (k.startsWith("hello:")) return <Hello scene={k.slice(6) as SceneId} />;
    if (k === "music") return <MusicMoment compact={compact} />;
    if (k === "timer") return <FocusMoment from={s.timerFrom} compact={compact} />;
    if (k === "note") return <NoteMoment compact={compact} onSnooze={() => dispatch({ type: "snooze" })} />;
    const id = k.slice(5) as SceneId;
    return id === "desktop" ? <IdleMoment /> : <IslandLive scene={id} compact={size !== "lg"} />;
  };

  return (
    <DeskLayer box={box} style={deskVars(s.scene)}>
      {/* The desktop itself: a click on the wallpaper closes what's open, as on Windows. */}
      <div className="absolute inset-0" onPointerDown={() => dispatch({ type: "closeAll" })}>
        {/* With no Scene on, the tour shows Code's wallpaper: the landscape belongs to the hero (lib/sectionWalls.ts). */}
        <Wallpaper scene={s.scene === "desktop" ? SECTION_WALL.tour : s.scene} srcs={walls} reduced={reduced} />
      </div>
      <DeskWidgets scene={s.scene} size={size} reduced={reduced} top={size === "sm" ? 64 : 72} one side="left" />
      <SceneKeysHud s={s} dispatch={dispatch} size={size} reduced={reduced} />

      <div className="absolute inset-x-0 top-3 z-30 flex justify-center">
        <IslandMorph k={islandKey(s)} scene={s.scene} reduced={reduced} render={render} />
      </div>

      <Tray s={s} dispatch={dispatch} apps={apps} width={trayW} reduced={reduced} />

      <div className="absolute inset-x-0 z-30 flex justify-center" style={{ bottom: DOCK_BOTTOM }}>
        <div className="relative">
          <StageDock scene={s.scene} reduced={reduced} still={s.editing}>
            <DockGlyph kind="start" />
            <DockSep />
            {apps.map((a, i) => (
              <DockApp
                key={`a${i}`}
                app={a}
                scene={s.scene}
                reduced={reduced}
                index={i}
                open={SCENE_BY_ID[s.scene].open.includes(a)}
                wiggle={s.editing}
                enter={s.fresh.includes(a)}
                demo={`app-${a}`}
                badge={s.editing ? <RemoveBadge label={APP_LABELS[a]} onClick={() => dispatch({ type: "toggleApp", app: a, inDock: true })} /> : undefined}
              />
            ))}
            <DockSep />
            {s.widgets.map((w, i) => (
              <DockWidget key={w} w={w} s={s} dispatch={dispatch} tile={tiles} reduced={reduced} index={i} />
            ))}
            <DockSep />
            <StatusButton s={s} dispatch={dispatch} />
            <EditButton s={s} dispatch={dispatch} wide={size === "lg"} />
          </StageDock>

          {/* Control Center rises from the status glyphs, right-aligned with the dock. */}
          <AnimatePresence>
            {s.cc && (
              <motion.div
                key="cc"
                data-demo="cc"
                role="dialog"
                aria-label="Control Center"
                className="dm-glass absolute right-0 rounded-[16px]"
                style={{ bottom: BAR + GAP_ABOVE_DOCK, width: 320, originX: 0.85, originY: 1 }}
                initial={reduced ? false : { opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0, transition: SNAP } : { opacity: 0, y: 12, scale: 0.97, transition: { duration: 0.16 } }}
                transition={reduced ? SNAP : RISE}
                onKeyDown={(e) => {
                  if (e.key === "Escape") dispatch({ type: "ccClose" });
                }}
              >
                <GlassFill scene={s.scene} reduced={reduced} strong />
                <div className="relative">
                  <Panel s={s.ccs} dispatch={(a) => dispatch({ type: "ccAct", a })} firstRef={firstRef} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Night light and brightness act on the whole screen, as plain overlays. */}
      <span className="pointer-events-none absolute inset-0 z-40 block bg-[#FF9440] transition-opacity duration-300" style={{ opacity: warmth(s.ccs) }} aria-hidden />
      <span className="pointer-events-none absolute inset-0 z-40 block bg-[#08090B] transition-opacity duration-300" style={{ opacity: dimness(s.ccs) }} aria-hidden />
    </DeskLayer>
  );
}

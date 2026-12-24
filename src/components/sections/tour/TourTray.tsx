"use client";

import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitCloudSun16 } from "@/components/icons/kitset/KitCloudSun16";
import { KitCpu16 } from "@/components/icons/kitset/KitCpu16";
import { KitPlay16 } from "@/components/icons/kitset/KitPlay16";
import { KitRotateLeft16 } from "@/components/icons/kitset/KitRotateLeft16";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, type Dispatch, type ReactNode } from "react";
import { AppIcon } from "@/components/icons";
import { ALL_SCENES, APP_LABELS, type AppId, type SceneId } from "@/lib/scenes";
import { TRAY_APPS, TRAY_WIDGETS, type DockSize, type GlassStyle, type TourAction, type TourState, type TourWidget } from "./model";
import { SNAP } from "./parts";

/**
 * Round 14 (Figma 373:20524 desktop, 373:20900 phone): "Build your dock". Apps
 * and widgets as tiles (a ring and a dot on the ones in the dock), Reset and
 * Done; on the desktop a column on the right for the dock's Edge, Size and
 * Style and the Scene. A click adds or takes out (the tour has no drag).
 */

const W_GLYPH: Record<string, ReactNode> = {
  clock: <KitClock16 />,
  weather: <KitCloudSun16 />,
  music: <KitPlay16 />,
  calendar: <KitCalendar16 />,
  system: <KitCpu16 />,
  timer: <KitTimer16 />,
};
const W_NAME: Record<string, string> = { clock: "Clock", weather: "Weather", music: "Now playing", calendar: "Today", system: "System", timer: "Focus timer" };
export const widgetName = (w: TourWidget) => W_NAME[w] ?? w;

const RISE = { type: "spring" as const, stiffness: 340, damping: 30, mass: 0.9 };

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; off?: string }[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div className="flex w-full flex-col gap-1.5">
      <span id={id} className="t-caption text-[var(--ink-2)]">
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="flex w-full gap-0.5 rounded-[9px] bg-[var(--kt-well)] p-[3px]">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            disabled={!!o.off}
            title={o.off}
            onClick={() => onChange(o.id)}
            className={`tt-seg t-label h-[26px] min-w-0 flex-1 rounded-[7px] px-2 ${value === o.id ? "is-on" : ""}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Tile({ on, label, demo, onClick, wide = false, children }: { on: boolean; label: string; demo: string; onClick: () => void; wide?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      data-demo={demo}
      aria-pressed={on}
      aria-label={`${label}, ${on ? "in the dock" : "add to the dock"}`}
      onClick={onClick}
      className={`tt-tile relative flex h-[72px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[12px] px-1 pb-2 pt-2.5 ${wide ? "w-[92px]" : "w-[72px]"} ${on ? "is-on" : ""}`}
    >
      {children}
      <span className={`t-caption w-full truncate text-center ${on ? "font-semibold text-[var(--kd-accent-on)]" : "text-[var(--ink-2)]"}`}>{label}</span>
      {on && <span className="absolute right-[7px] top-[7px] h-1.5 w-1.5 rounded-full bg-[var(--kd-accent-on)]" aria-hidden />}
    </button>
  );
}

const SIZES: { id: DockSize; label: string }[] = [
  { id: "S", label: "S" },
  { id: "M", label: "M" },
  { id: "L", label: "L" },
];
const STYLES: { id: GlassStyle; label: string }[] = [
  { id: "clear", label: "Clear" },
  { id: "prism", label: "Prism" },
  { id: "frost", label: "Frost" },
  { id: "solid", label: "Solid" },
];

export function TourTray({
  s,
  dispatch,
  apps,
  width,
  phone,
  reduced,
  bottom,
  thumb,
  look,
}: {
  s: TourState;
  dispatch: Dispatch<TourAction>;
  apps: AppId[];
  width: number;
  phone: boolean;
  reduced: boolean;
  bottom: number;
  thumb: (id: SceneId) => string;
  /** The Scene whose wall is under the sheet (round 30b: the guard where its patches are mixed). */
  look: SceneId;
}) {
  const appTiles = (
    <div className={phone ? "grid grid-cols-4 gap-1.5" : "flex flex-wrap gap-1.5"}>
      {TRAY_APPS.map((a) => {
        const on = apps.includes(a);
        return (
          <Tile key={a} on={on} label={APP_LABELS[a]} demo={`tray-app-${a}`} onClick={() => dispatch({ type: "toggleApp", app: a, inDock: on })}>
            <AppIcon app={a} size={30} onDark />
          </Tile>
        );
      })}
    </div>
  );
  const widgetTiles = (
    <div className={phone ? "grid grid-cols-3 gap-1.5" : "flex flex-wrap gap-1.5"}>
      {TRAY_WIDGETS.map((w) => {
        const on = s.widgets.includes(w);
        return (
          <Tile key={w} wide on={on} label={widgetName(w)} demo={`tray-widget-${w}`} onClick={() => dispatch({ type: "toggleWidget", w })}>
            <span className="grid h-[30px] w-[30px] place-items-center rounded-[9px] bg-[var(--kt-chip-base)] text-[var(--ink)] [&>svg]:h-4 [&>svg]:w-4" aria-hidden>
              {W_GLYPH[w]}
            </span>
          </Tile>
        );
      })}
    </div>
  );
  const head = (title: string, note: string, extra = "") => (
    <p className={`flex items-baseline gap-2 whitespace-nowrap ${extra}`}>
      <span className="t-title text-[var(--ink)]">{title}</span>
      <span className="t-caption text-[var(--ink-2)]">{note}</span>
    </p>
  );
  const done = (
    <button type="button" data-demo="done" onClick={() => dispatch({ type: "edit" })} className="tt-done t-title h-9 shrink-0 rounded-[12px] px-4">
      Done
    </button>
  );
  const style = <Seg label="Style" value={s.glass} options={STYLES} onChange={(v) => dispatch({ type: "glass", style: v })} />;

  return (
    <div className="pointer-events-none absolute inset-x-0 z-30 flex justify-center" style={{ bottom }}>
      <AnimatePresence>
        {s.editing && (
          <motion.div
            key="tray"
            data-demo="tray"
            role="dialog"
            aria-label="Build your dock"
            data-scene={look}
            className="kg tt-sheet pointer-events-auto flex flex-col gap-4 rounded-[20px] p-5"
            style={{ width, originY: 1 }}
            initial={reduced ? false : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: SNAP } : { opacity: 0, y: 18, scale: 0.98, transition: { duration: 0.18 } }}
            transition={reduced ? SNAP : RISE}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="t-d-s text-[var(--ink)]">Build your dock</p>
                <p className="t-label max-w-[520px] text-[var(--ink-2)]">Click an app or a widget to add it to the dock, or to take it out. The minus removes it too.</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!phone && (
                  <button type="button" onClick={() => dispatch({ type: "resetDock" })} className="tt-reset t-title flex h-9 items-center gap-1.5 rounded-[12px] px-3">
                    <KitRotateLeft16 style={{ width: 15, height: 15 }} aria-hidden />
                    Reset
                  </button>
                )}
                {done}
              </div>
            </div>

            {phone ? (
              <>
                {/* Opened from the dock menu's Widgets (the tour's edit chapter), the widgets take the apps' place. */}
                <div className="flex flex-col gap-2">
                  {s.trayWidgets ? head("Widgets", "Up to 6 in the dock") : head("Apps", `${apps.length} in the dock`)}
                  {s.trayWidgets ? widgetTiles : appTiles}
                </div>
                {style}
              </>
            ) : (
              <div className="flex items-start gap-6">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  {head("Apps", `${apps.length} in the dock`)}
                  {appTiles}
                  {head("Widgets", "Up to 6 in the dock, any number on the desktop", "pt-2.5")}
                  {widgetTiles}
                </div>
                <div className="flex w-[280px] shrink-0 flex-col gap-3 border-l border-[var(--kt-line)] pl-6">
                  <Seg
                    label="Edge"
                    value="bottom"
                    options={[
                      { id: "bottom", label: "Bottom" },
                      { id: "left", label: "Left", off: "Left and right edges are in the app" },
                      { id: "right", label: "Right", off: "Left and right edges are in the app" },
                    ]}
                    onChange={() => {}}
                  />
                  <Seg label="Size" value={s.dockSize} options={SIZES} onChange={(v) => dispatch({ type: "dockSize", size: v })} />
                  {style}
                  <div className="flex flex-col gap-1.5">
                    <span className="t-caption text-[var(--ink-2)]">Scene</span>
                    <div role="radiogroup" aria-label="Scene" className="flex gap-1">
                      {ALL_SCENES.map((x) => {
                        const on = s.scene === x.id;
                        return (
                          <button
                            key={x.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            aria-label={x.id === "desktop" ? "Your desktop" : x.name}
                            title={x.id === "desktop" ? "Your desktop" : x.name}
                            onClick={() => dispatch({ type: "scene", id: x.id })}
                            className={`tt-scene h-6 w-8 overflow-hidden rounded-[6px] ${on ? "is-on" : ""}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={thumb(x.id)} alt="" className="h-full w-full object-cover" draggable={false} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * The dock's own menu, as the app opens it on a right-click on Start or the empty glass
 * (kaleodock-app src-tauri/src/menu.rs, open_dock_menu). Widgets opens the tray, as in the app
 * it opens the widget library; the rest only close the menu here. Truth check, row 2: the
 * tour's caption is "Right-click the dock and choose Widgets."
 */
const DOCK_MENU: { label: string; hint?: string; demo?: string }[] = [
  { label: "Show desktop", hint: "Win + D" },
  { label: "Hide the dock automatically" },
  { label: "Use Kaleo's Alt+Tab" },
  { label: "Widgets", demo: "menu-widgets" },
  { label: "Settings" },
  { label: "Quit Kaleo Dock" },
];

export function DockMenu({ s, dispatch, bottom, left, look, reduced }: { s: TourState; dispatch: Dispatch<TourAction>; bottom: number; left: number; look: SceneId; reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!s.menu) return;
    // Esc closes it; so does a press anywhere outside it, as a menu does.
    const key = (e: KeyboardEvent) => e.key === "Escape" && dispatch({ type: "menu", open: false });
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && dispatch({ type: "menu", open: false });
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", down, true);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", down, true);
    };
  }, [s.menu, dispatch]);
  return (
    <div className="pointer-events-none absolute z-40" style={{ bottom, left }}>
      <AnimatePresence>
        {s.menu && (
          <motion.div
            key="menu"
            ref={ref}
            role="menu"
            aria-label="Dock menu"
            data-demo="dock-menu"
            data-scene={look}
            className="kg tt-sheet pointer-events-auto flex w-[248px] flex-col rounded-[16px] p-1.5"
            style={{ originX: 0, originY: 1 }}
            initial={reduced ? false : { opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: SNAP } : { opacity: 0, y: 6, transition: { duration: 0.14 } }}
            transition={reduced ? SNAP : { type: "spring", stiffness: 520, damping: 38 }}
          >
            {DOCK_MENU.map((it) => (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                data-demo={it.demo}
                onClick={() => dispatch(it.demo ? { type: "edit", widgets: true } : { type: "menu", open: false })}
                className="td-row flex items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[12.5px] font-medium leading-4 text-[var(--ink)]"
              >
                <span className="flex-1">{it.label}</span>
                {it.hint && <span className="t-caption text-[var(--ink-2)]">{it.hint}</span>}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

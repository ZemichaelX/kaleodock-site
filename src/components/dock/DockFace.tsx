"use client";

import { KitSearch20 } from "@/components/icons/kitset/KitSearch20";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitSearch24 } from "@/components/icons/kitset/KitSearch24";
import { memo, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AppIconOn, StartGlyph } from "@/components/icons";
import { WIDGET_COMPACT, WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { DOCK_SIZES, MAX_WIDGETS_IN_DOCK, defaultLayout, type BatteryStyle, type DockItem, type DockSize } from "@/lib/dockSetup";
import { DOCK_GAP } from "@/lib/editMode";
import { SCENE_BY_ID, type AppId, type GlassStyle, type SceneId, type WidgetId } from "@/lib/scenes";
import { useReducedMotion } from "@/lib/state";
import { DOCK_BOTTOM } from "@/lib/trayHeight";
import { AppMarks, appState, runningApps } from "./AppExtras";
import { ClockTile, WifiTile } from "./SystemTiles";
import { collapseDock } from "./collapse";
import { SystemTray, trayLength, type TrayPlan } from "./SystemTray";
import { PART_W, TrayBell } from "./TrayParts";
import { DockPicture } from "./store";
import { wallTileStyle } from "@/lib/wallFocal";
import { toneForInk } from "@/lib/tone";

/**
 * Round 24b (C): the hero's dock as a picture, for the desks in the sections (Seven
 * moods, Before and after, Try it) and the small docks (Four kinds of glass, Set up,
 * More than a taskbar).
 *
 * The hero's Dock (playground/Dock.tsx) is the interactive shell: Edit mode, drag and
 * drop, magnification, search, the saved setup, fitted to the viewport. It holds
 * page-wide singletons (the drop zones, one flyout per id, the wallpaper drift, the
 * Scene's track), so a second copy of it on the page would take them over. This face
 * draws the same dock from the same parts, for a given Scene and desk width:
 * - the bar and its glass (.kdock.is-wide, .kdock-glass), the metrics (DOCK_SIZES), the
 *   group gaps and separators;
 * - the app slots with their run dots (AppMarks, .td-run; round 25d: no badges or progress);
 * - the widget chips (hero/widgets.tsx, Widget), each Scene's own from its default dock
 *   (dockSetup.ts, defaultLayout), at the chip widths the hero uses;
 * - the tray's round tiles (SystemTray: overflow, bell, Battery, Wi-Fi, Sound and the
 *   Clock, no day bar), the wallpaper button, Edit and Show desktop;
 * - the hero's collapse rules (fitFull, from Dock.tsx's fitBottom), so a desk 1280
 *   wide shows what the hero shows on a 1280 screen.
 *
 * As a picture (`still`, the default) it is inert and hidden from assistive tech, its
 * tray mounts no flyout (store.ts, DockPicture), and its live readings tick only while
 * its section is near the viewport (every section that shows one sits in a LiveScope).
 * It takes its Scene as a prop and never reads the page's: a hero Scene switch does not
 * re-render a face that shows a fixed Scene (its app icons read only the icon set).
 *
 * The tour (Try it) passes its own interactive pieces in (apps, chips, a cover over the
 * tray that opens its Control Center, Edit), so its model keeps driving the dock.
 */

export type DockInk = "light" | "dark";
type Metrics = (typeof DOCK_SIZES)["M"];

const GAP = DOCK_GAP;
/** A widget chip in the bottom dock is 40px tall (Figma). */
const CHIP_H = 40;
/** Edit and Done share one fixed width (Dock.tsx, EDIT_WIDE). */
const EDIT_WIDE = 73;
const chipWidth = (id: WidgetId, slim: boolean) => (slim ? (WIDGET_COMPACT[id] ?? WIDGET_WIDTH[id]) : WIDGET_WIDTH[id]);

export type DockFit = {
  phone: boolean;
  /** 1280 and up: the full clock (the hero's `wide`). */
  wide: boolean;
  /** 640 and up: the tray and Show desktop. */
  quick: boolean;
  /** The dock's distance from each side of the desk. */
  inset: number;
  apps: AppId[];
  widgets: { id: WidgetId; slim: boolean }[];
  plan: TrayPlan;
  /** Keep mode: below 1 when everything kept is wider than the desk, the scale that fits it. */
  scale: number;
};

/**
 * The hero's collapse rules for the full bottom dock (Dock.tsx, fitBottom), for a desk
 * `width` px wide: the order is in collapse.ts (round 32: the Calendar goes first and
 * whole; from 1280 the apps and the language outrank the other widgets). `trayExtra` is
 * room the caller's own tray parts take (the tour's battery on phones), in 1x px.
 *
 * `keep` (the tour, where the visitor adds apps and widgets in Edit): nothing drops, as
 * every item stays in the hero's dock while it is edited; the tiles and Now playing's label
 * still collapse first, and a dock still wider than the desk is scaled down to fit (`scale`).
 */
export function fitFull({
  items,
  width,
  m,
  scene,
  battery = "liquid",
  inset: insetIn,
  trayExtra = 0,
  keep = false,
  phoneTiles = 0,
}: {
  items: DockItem[];
  width: number;
  m: Metrics;
  scene: SceneId;
  battery?: BatteryStyle;
  inset?: number;
  trayExtra?: number;
  keep?: boolean;
  /** Phones: keep this many of the dock's tiles (the Scenes desk, Figma 142:5808 Device=Phone). */
  phoneTiles?: number;
}): DockFit {
  const phone = width < 640;
  const wide = width >= 1280;
  const quick = width >= 640;
  const inset = insetIn ?? (width >= 768 ? 32 : 16);
  // Padding: 10 + 1 (rim) on the left, 8 + 1 on the right.
  const inner = width - 2 * inset - 20;
  const privacy = scene === "desktop" || scene === "stream" || scene === "create";
  const plan0: TrayPlan = { tiles: "icon", extras: false, privacy, clock: wide ? "full" : "compact" };
  const trayGroupW = (p: TrayPlan) => (phone ? 48 + GAP + 40 : trayLength(p, battery) + GAP + 1 + GAP + 48 + GAP + (wide ? EDIT_WIDE : 40) + GAP + PART_W.showDesktop) * m.zoom + trayExtra;
  const apps = items.filter((i): i is Extract<DockItem, { k: "app" }> => i.k === "app").map((i) => i.id);
  const tiles = items.filter((i): i is Extract<DockItem, { k: "widget" }> => i.k === "widget");
  const all = phone ? tiles.slice(0, phoneTiles) : tiles.slice(0, MAX_WIDGETS_IN_DOCK);
  const appsW = (k: number) => (phone ? 1 : 2) * m.icon + k * m.icon + (phone ? k : k + 1) * GAP;
  const chipW = (id: string, slim: boolean) => chipWidth(id as WidgetId, slim) * m.zoom;
  const needOf = (a: number, ws: typeof all, slim: Set<string>, p: TrayPlan) =>
    appsW(a) + (ws.length ? ws.reduce((t, w) => t + chipW(w.id, slim.has(w.id)), 0) + 6 * (ws.length - 1) : 0) + trayGroupW(p) + (ws.length ? 2 * 16 + 2 : 16 + 1);
  let a: number;
  let ws = all;
  let slim = new Set<string>();
  let plan = plan0;
  let scale = 1;
  if (keep) {
    // Nothing drops: Now playing goes compact, the tray gives back what fits, and a dock
    // still wider than the desk is scaled down. The Calendar keeps its event (round 32).
    a = apps.length;
    if (!phone && needOf(a, ws, slim, plan0) > inner && ws.some((w) => w.id === "nowplaying")) slim = new Set(["nowplaying"]);
    const extras = { ...plan0, extras: true };
    if (!phone && needOf(a, ws, slim, extras) <= inner) plan = extras;
    const full: TrayPlan = { ...plan, tiles: "full" };
    if (!phone && needOf(a, ws, slim, full) <= inner) plan = full;
    scale = Math.min(1, inner / needOf(a, ws, slim, plan));
  } else if (!phone) {
    const r = collapseDock({ apps: apps.length, widgets: all, appsW, chipW, trayW: trayGroupW, inner, plan0, wide, fullTiles: "full" });
    a = r.a;
    ws = r.list.slice(0, r.n);
    slim = r.slim;
    plan = r.plan;
  } else if (ws.length) {
    // The Scenes desk on a phone (Figma): two apps and the Scene's first tile, Now playing
    // compact, scaled down if the row is still wider than the desk.
    a = Math.min(2, apps.length);
    slim = new Set(["nowplaying"]);
    scale = Math.min(1, inner / needOf(a, ws, slim, plan0));
  } else {
    // The hero's phone dock always fits; a caller's extra tray part may not.
    a = Math.min(3, apps.length);
    while (needOf(a, ws, slim, plan0) > inner && a > 1) a--;
  }
  let shown = apps.slice(0, a);
  // Phones (Figma 127:1080): the Desktop Scene's dock leads with Chrome, Spotify and Discord.
  if (phone && scene === "desktop") {
    const first: AppId[] = ["chrome", "spotify", "discord"];
    const rank = (x: AppId) => (first.includes(x) ? first.indexOf(x) : first.length);
    shown = [...apps].sort((x, y) => rank(x) - rank(y)).slice(0, a);
  }
  return { phone, wide, quick, inset, apps: shown, widgets: ws.map((w) => ({ id: w.id, slim: slim.has(w.id) })), plan, scale };
}

/* ---------- The parts, as the hero draws them ---------- */

/** One app slot (Dock.tsx, DockEntry and AppGlyph): the icon, its attention glow, the run dot. */
export const DockFaceApp = memo(function DockFaceApp({ app, scene, m, ink, running = false }: { app: AppId; scene: SceneId; m: Metrics; ink: DockInk; running?: boolean }) {
  return (
    <span className="relative grid h-full w-full place-items-center">
      <span className="relative grid place-items-center" style={{ width: m.icon, height: m.icon }}>
        <AppIconOn app={app} size={Math.round((m.icon * 26) / 44)} dark={ink === "light"} />
        <AppMarks scene={scene} app={app} box={m.icon} running={running} />
      </span>
      {running && <span className={`td-run absolute -bottom-[6px] left-1/2 -translate-x-1/2 rounded-full ${appState(scene, app)?.attention ? "is-wide" : ""}`} aria-hidden />}
    </span>
  );
});

/**
 * A widget chip (Dock.tsx, DockEntry): the hero's chip in its own glass, zoomed with the dock size.
 * Only the system chip shows something per Scene (Game's GPU), so the others take the Desktop's
 * and a face that changes Scene keeps them as they are.
 */
export const DockFaceChip = memo(function DockFaceChip({ id, scene, m, slim = false, children }: { id: WidgetId; scene: SceneId; m: Metrics; slim?: boolean; children?: ReactNode }) {
  return (
    <span className="dock-chip gc-surface block shrink-0 overflow-hidden rounded-[20px]" data-chip={id}>
      <span className="block" style={{ zoom: m.zoom, width: chipWidth(id, slim), height: CHIP_H }}>
        {children ?? <Widget id={id} scene={scene} compact={slim} />}
      </span>
    </span>
  );
});

/** The small docks' tray tiles; memoised, so a face that changes Scene leaves them alone. */
const MiniTray = memo(function MiniTray({ parts, reduced }: { parts: string; reduced: boolean }) {
  return (
    <>
      {parts
        .split(",")
        .filter(Boolean)
        .map((p) =>
          p === "bell" ? (
            <TrayBell key={p} edge="bottom" reduced={reduced} count={false} />
          ) : p === "wifi" ? (
            <WifiTile key={p} layout="icon" edge="bottom" reduced={reduced} />
          ) : (
            <ClockTile key={p} layout={p === "clock" ? "full" : "compact"} edge="bottom" reduced={reduced} />
          ),
        )}
    </>
  );
});

/** The full dock's tray (SystemTray) for a plan, memoised on the plan's values. */
const FullTray = memo(function FullTray({ tiles, extras, privacy, clock, reduced }: TrayPlan & { reduced: boolean }) {
  return <SystemTray plan={{ tiles, extras, privacy, clock }} edge="bottom" reduced={reduced} still battery="liquid" />;
});

export const DockFaceSep = () => <span className="dock-sep block h-7 w-px shrink-0" aria-hidden />;

/** The wallpaper button's face (WallpaperButton.tsx): a tiny copy of the wallpaper. */
export function DockFaceWallpaper({ scene, thumb }: { scene: SceneId; thumb?: string }) {
  return (
    <span className="edit-btn wpk-btn flex h-11 w-12 shrink-0 items-center justify-center self-center rounded-[12px]" aria-hidden>
      <span className="wpk-btn-thumb block h-[22px] w-8 rounded-[6px]" style={wallTileStyle(scene, thumb, 32, 22)} />
    </span>
  );
}

/** Edit's face (Dock.tsx, EditButton): a well with the glyph and "Edit"; the glyph alone on phones. */
export function DockFaceEdit({ phone }: { phone: boolean }) {
  return (
    <span
      className={`edit-btn dock-edit flex h-9 shrink-0 items-center justify-center gap-1.5 self-center rounded-[12px] leading-none ${phone ? "w-10" : "t-title pl-3 pr-3.5"}`}
      style={phone ? undefined : { width: EDIT_WIDE }}
      aria-hidden
    >
      <KitEdit16 style={{ width: 16, height: 16 }} />
      {!phone && <span>Edit</span>}
    </span>
  );
}

/** Start and Search (Dock.tsx, FixedIcon). */
function FixedFace({ m, kind }: { m: Metrics; kind: "start" | "search" }) {
  return (
    <span className="dock-item relative grid shrink-0 place-items-center" style={{ width: m.icon, height: m.icon }} data-face={kind} aria-hidden>
      {kind === "start" ? (
        <StartGlyph size={Math.round((m.icon * 26) / 44)} />
      ) : (
        <SearchGlyph px={Math.round((m.icon * 20) / 44)} />
      )}
    </span>
  );
}

/** The small docks' tray parts. */
export type MiniTrayPart = "bell" | "wifi" | "clock" | "clock-compact";

type FaceProps = {
  scene: SceneId;
  /** The ink on the dock: light over a dark wallpaper, dark over a light one (Figma Dock, Tone Dark and Light). */
  ink: DockInk;
  /** The desk's width the full dock is laid out for (the hero's viewport width). */
  width: number;
  /** "full": the hero's full-width dock, placed at the desk's bottom. "mini": shrink-wrapped, for the small docks. */
  shape?: "full" | "mini";
  /** The dock's apps and widgets; the Scene's default dock when left out. */
  items?: DockItem[];
  size?: DockSize;
  /** A finish of its own (Four kinds of glass, the tour's Style); the page's otherwise. */
  glass?: GlassStyle;
  /** Full shape: distance from the desk's bottom, and from its sides (the hero's when left out). */
  bottom?: number;
  inset?: number;
  /** Mini shape: Search, the tray parts, and Wallpaper and Edit. */
  search?: boolean;
  tray?: MiniTrayPart[];
  system?: boolean;
  /** A picture (inert, hidden from assistive tech). The tour passes false and its own pieces. */
  still?: boolean;
  renderApp?: (app: AppId, index: number, face: ReactNode) => ReactNode;
  renderWidget?: (id: WidgetId, chip: ReactNode, index: number) => ReactNode;
  /** Over the tray (its tiles stay pictures): the tour's button that opens its Control Center. */
  trayCover?: ReactNode;
  /** In place of the computed tray, on every width (the tour's phone dock keeps a battery). */
  trayParts?: ReactNode;
  trayExtra?: number;
  /** Full shape: every item stays, scaled down to fit if need be (fitFull, keep). */
  keep?: boolean;
  /** Phones: tiles to keep (fitFull). */
  phoneTiles?: number;
  edit?: ReactNode;
  thumb?: string;
  className?: string;
  style?: CSSProperties;
};

/** The hero's dock, drawn for a Scene and a desk (see the top of this file). */
export const DockFace = memo(function DockFace(props: FaceProps) {
  const { scene, ink, width, shape = "full", size = "M", glass, still = true, className = "", style } = props;
  const reduced = useReducedMotion();
  const m = DOCK_SIZES[size];
  const items = props.items ?? defaultLayout(scene).items;
  const running = runningApps(scene, {});
  const mini = shape === "mini";
  const fit = mini
    ? null
    : fitFull({ items, width, m, scene, inset: props.inset, trayExtra: props.trayExtra, keep: props.keep, phoneTiles: props.phoneTiles });
  const phone = fit?.phone ?? false;
  const apps = fit ? fit.apps : items.filter((i): i is Extract<DockItem, { k: "app" }> => i.k === "app").map((i) => i.id);
  const widgets = fit ? fit.widgets : items.filter((i): i is Extract<DockItem, { k: "widget" }> => i.k === "widget").map((i) => ({ id: i.id, slim: i.id === "calendar" }));
  const showSearch = mini ? props.search !== false : !phone;

  const appNodes = apps.map((app, i) => {
    const face = <DockFaceApp app={app} scene={scene} m={m} ink={ink} running={running.includes(app)} />;
    return props.renderApp ? (
      props.renderApp(app, i, face)
    ) : (
      <span key={app} className="dock-item relative shrink-0" style={{ width: m.icon, height: m.icon }}>
        {face}
      </span>
    );
  });
  const chipNodes = widgets.map((w, i) => {
    const chip = <DockFaceChip id={w.id} scene={w.id === "system" ? scene : "desktop"} m={m} slim={w.slim} />;
    return props.renderWidget ? (
      props.renderWidget(w.id, chip, i)
    ) : (
      <span key={w.id} className="relative shrink-0 self-center">
        {chip}
      </span>
    );
  });

  const miniParts = (props.tray ?? []).join(",");
  // The tray's tiles are the hero's own; here they open nothing (DockPicture).
  const trayTiles = props.trayParts ?? (mini ? <MiniTray parts={miniParts} reduced={reduced} /> : fit?.quick ? <FullTray {...fit.plan} reduced={reduced} /> : null);
  const hasTray = mini ? !!miniParts || !!props.trayParts : !!props.trayParts || !!fit?.quick;
  const tray = hasTray && (
    <span className="relative flex shrink-0 items-center" style={{ gap: 6 }}>
      <span className="flex items-center" style={{ gap: 6 }} inert={!still || undefined}>
        {trayTiles}
      </span>
      {props.trayCover}
    </span>
  );
  const showSystem = mini ? !!props.system : true;
  const system = showSystem && (
    <>
      {hasTray && <DockFaceSep />}
      {/* Truth check (Lane 5, row 15): the app's dock has no wallpaper button (wallpapers are a page in
          Settings), so the dock pictures don't draw one. Edit stays: it is the page's own control. */}
      {props.edit ?? <DockFaceEdit phone={phone} />}
      {!phone && <span className="td-showdesk relative h-11 w-3 shrink-0 self-center" aria-hidden />}
    </>
  );

  const vars = { "--accent": SCENE_BY_ID[scene].accent, ...style } as CSSProperties;
  // Keep mode, wider than the desk: laid out that much wider and scaled down from its bottom left.
  const k = fit?.scale ?? 1;
  const fitted: CSSProperties = k < 1 ? { width: `${100 / k}%`, flex: "none", transform: `scale(${k})`, transformOrigin: "0 100%" } : {};
  const bar = (
    <div
      className={`kdock is-wide kd-face relative flex items-center ${mini ? "w-max" : "w-full justify-between"} ${still ? "pointer-events-none" : ""} ${className}`}
      style={{ height: m.bar, paddingBlock: m.pad, paddingLeft: 11, paddingRight: 9, gap: mini ? 12 : undefined, ...fitted, ...vars }}
      data-tone={toneForInk(ink)}
      data-glass={glass}
      inert={still || undefined}
      aria-hidden={still || undefined}
      role={still ? undefined : "toolbar"}
      aria-label={still ? undefined : "Dock"}
    >
      <span className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <span className="kdock-glass absolute inset-0 rounded-[24px]" />
      </span>
      <div data-g="apps" className="relative flex shrink-0 items-center" style={{ gap: GAP }}>
        <FixedFace m={m} kind="start" />
        {showSearch && <FixedFace m={m} kind="search" />}
        {appNodes}
      </div>
      {chipNodes.length > 0 && <DockFaceSep />}
      {chipNodes.length > 0 && (
        <div data-g="widgets" className="flex shrink-0 items-center" style={{ gap: 6 }}>
          {chipNodes}
        </div>
      )}
      {(hasTray || showSystem) && <DockFaceSep />}
      {(hasTray || showSystem) && (
        <div data-g="tray" className="flex shrink-0 items-center">
          {/* Zoomed with the dock size, as the hero's tray group is. */}
          <div className="flex items-center" style={{ gap: 6, zoom: m.zoom }}>
            {tray}
            {system}
          </div>
        </div>
      )}
    </div>
  );

  const placed = mini ? (
    bar
  ) : (
    <div className="absolute flex" style={{ bottom: props.bottom ?? DOCK_BOTTOM, left: fit!.inset, right: fit!.inset }}>
      {bar}
    </div>
  );
  return <DockPicture.Provider value>{placed}</DockPicture.Provider>;
});

/** Scales a picture to `fill` of its box's width (at most `max`); layout widths only, so it never loops. */
function useFitScale(fill: number, max: number) {
  const box = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useLayoutEffect(() => {
    const b = box.current;
    const f = face.current;
    if (!b || !f) return;
    // Layout widths: the scale (a transform) never changes them, so this never loops.
    const read = () => {
      const w = f.offsetWidth;
      if (w) setK(Math.min(max, (b.clientWidth * fill) / w));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(b);
    ro.observe(f);
    return () => ro.disconnect();
  }, [fill, max]);
  return { box, face, k };
}

/**
 * A small dock (Four kinds of glass, Set up): the face in its mini shape at 1x, scaled
 * down as one picture to `fill` of its box's width (at most `max`), so rims, type and
 * gaps shrink together. It shows the parts of the current dock: Start and the Scene's
 * first apps with their run dots, the Focus timer's ring, the calendar's glyph, the
 * bell and the Clock.
 */
export function DockMini({
  scene,
  ink,
  glass,
  apps = 3,
  widgets = MINI_WIDGETS,
  tray = MINI_TRAY,
  fill = 0.86,
  max = 0.6,
}: {
  scene: SceneId;
  ink: DockInk;
  glass?: GlassStyle;
  apps?: number;
  widgets?: WidgetId[];
  tray?: MiniTrayPart[];
  fill?: number;
  max?: number;
}) {
  const items = useMemo<DockItem[]>(() => {
    const own = defaultLayout(scene)
      .items.filter((i): i is Extract<DockItem, { k: "app" }> => i.k === "app" && i.id !== "pinwall")
      .slice(0, apps);
    return [...own, ...widgets.map((id) => ({ k: "widget" as const, id }))];
  }, [scene, apps, widgets]);
  return <DockStill scene={scene} tone={toneForInk(ink)} glass={glass} items={items} tray={tray} fill={fill} max={max} />;
}

/**
 * Round 25d: the site's one dock as a still picture, for any section or thumbnail that shows
 * a dock (the Four kinds of glass thumbnails included): the hero's tiles (one component per
 * tile type), never redrawn. Props: the Scene, the dock's own `tone` (the surface tone of its
 * glass: "light" glass takes dark ink, "dark" glass light ink), the dock `size` (S, M, L), and
 * its `items` (apps and widgets; the Scene's default dock when left out). The tray parts, the
 * glass finish, Search and Wallpaper/Edit are optional. Scaled as one picture to `fill` of its
 * box (at most `max`); inert, hidden from assistive tech, no flyouts, no hover.
 */
export function DockStill({
  scene,
  tone,
  size = "M",
  items,
  glass,
  tray = MINI_TRAY,
  search = false,
  system = false,
  fill = 0.86,
  max = 0.6,
}: {
  scene: SceneId;
  tone: "light" | "dark";
  size?: DockSize;
  items?: DockItem[];
  glass?: GlassStyle;
  tray?: MiniTrayPart[];
  search?: boolean;
  system?: boolean;
  fill?: number;
  max?: number;
}) {
  const { box, face, k } = useFitScale(fill, max);
  return (
    <div ref={box} className="relative w-full" style={{ height: Math.round(DOCK_SIZES[size].bar * k) }}>
      <div ref={face} className="absolute bottom-0 left-1/2 w-max" style={{ transform: `translateX(-50%) scale(${k})`, transformOrigin: "50% 100%", visibility: k ? undefined : "hidden" }}>
        <DockFace scene={scene} ink={tone === "light" ? "dark" : "light"} glass={glass} size={size} shape="mini" width={0} items={items} search={search} tray={tray} system={system} />
      </div>
    </div>
  );
}
const MINI_WIDGETS: WidgetId[] = ["pomodoro", "calendar"];
const MINI_TRAY: MiniTrayPart[] = ["bell", "clock"];

/** Search at the dock's size: the Kitset drawing made for its box (16, 20 or 24), never scaled. */
function SearchGlyph({ px }: { px: number }) {
  const G = px <= 17 ? KitSearch16 : px <= 21 ? KitSearch20 : KitSearch24;
  return <G style={{ width: px, height: px, color: "var(--ink)" }} />;
}

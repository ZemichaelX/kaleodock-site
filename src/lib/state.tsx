"use client";

import { countScene } from "@/lib/count";
import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { IDLE_MS } from "./autoTour";
import { applySceneToRoot, watchSections } from "./sceneVars";
import { whenIdle } from "./idle";
import { edit } from "./editMode";
import { isWallpaperPickerOpen } from "./customWallpaper";
import { engine, type GlassMode } from "./glass/engine";
import { prepareHeroWalls } from "./heroWalls";
import { ALL_SCENES, SCENES, SCENE_BY_ID, inkFor, type GlassStyle, type Scene, type SceneId } from "./scenes";

type Ctx = {
  scene: Scene;
  setScene: (id: SceneId, opts?: { fromUser?: boolean }) => void;
  style: GlassStyle;
  setStyle: (s: GlassStyle) => void;
  mode: GlassMode;
  reduced: boolean;
  /** Touch or narrow screen: no hotkeys, scenes play as a loop. */
  demo: boolean;
  ink: "dark" | "light";
  icons: Record<string, string>;
};

type Flags = Omit<Ctx, "scene" | "ink">;

/*
 * Two contexts. The Scene itself (and the glass ink, which follows it) changes
 * on every switch; everything else (setScene, style, mode, reduced motion,
 * demo, icons) does not. Components that only need the second read
 * useSceneFlags() and never re-render on a Scene switch.
 */
const SceneCtx = createContext<Ctx | null>(null);
const FlagsCtx = createContext<Flags | null>(null);

export function useScene() {
  const c = useContext(SceneCtx);
  if (!c) throw new Error("useScene outside provider");
  return c;
}

/**
 * Holds the Scene for a part of the page that is off screen (LiveScope sets
 * \`live\`). While it is off, a Scene switch re-renders nothing inside it: the
 * readers below keep the Scene they last showed. When it comes near again it
 * catches up in one render (LiveScope flips \`live\` in a transition). The
 * page's colour tokens still change at once, through the root's CSS variables.
 */
export function SceneHold({ live, children }: { live: boolean; children: ReactNode }) {
  const outer = useContext(SceneCtx);
  const [held, setHeld] = useState(outer);
  if (live && held !== outer) setHeld(outer);
  return <SceneCtx.Provider value={live ? outer : held}>{children}</SceneCtx.Provider>;
}

/** Everything but the Scene: stable across Scene switches. */
/**
 * Round 25: the icon set alone, for dock pictures on pages without a SceneProvider
 * (/wallpapers, /thanks). The page reads the map on the server (appIcons.server.ts).
 */
const IconSetCtx = createContext<Record<string, string> | null>(null);
export function IconSetProvider({ icons, children }: { icons: Record<string, string>; children: ReactNode }) {
  return <IconSetCtx.Provider value={icons}>{children}</IconSetCtx.Provider>;
}
const NO_ICONS: Record<string, string> = {};
/** The icon set: the page's SceneProvider's, else an IconSetProvider's, else none (neutral tiles). */
export function useIconSet(): Record<string, string> {
  const flags = useContext(FlagsCtx);
  const own = useContext(IconSetCtx);
  return flags?.icons ?? own ?? NO_ICONS;
}

export function useSceneFlags() {
  const c = useContext(FlagsCtx);
  if (!c) throw new Error("useSceneFlags outside provider");
  return c;
}

/** The Scene context if there is one (the home page), or null (legal pages, /widgets without a provider). */
export function useSceneOptional() {
  return useContext(SceneCtx);
}

/*
 * The Scene the visitor just picked, updated synchronously in the click (or
 * key) handler. Only the controls that show the choice read it (the Scene
 * cards, Kai, the hero's Scene keys), so they answer in the same frame; the
 * page-wide switch follows in a transition (see setScene).
 */
let activeId: SceneId = "desktop";
const activeListeners = new Set<() => void>();
function setActiveId(id: SceneId) {
  if (id === activeId) return;
  activeId = id;
  activeListeners.forEach((fn) => fn());
}
/*
 * Scene switches as they happen, for the hero's Scenes hint. \`auto\` is true
 * for the phones-only loop, which no visitor asked for.
 */
const switchListeners = new Set<(id: SceneId, auto: boolean) => void>();
let autoSwitching = false;
export function onSceneSwitch(fn: (id: SceneId, auto: boolean) => void) {
  switchListeners.add(fn);
  return () => {
    switchListeners.delete(fn);
  };
}

/** Whether one Scene is the picked one. Re-renders only the two readers whose answer flips, not every reader. */
export function useIsActiveScene(id: SceneId): boolean {
  return useSyncExternalStore(
    (cb) => {
      activeListeners.add(cb);
      return () => activeListeners.delete(cb);
    },
    () => activeId === id,
    () => id === "desktop",
  );
}

/** The picked Scene, read at event time (no subscription): for handlers that only need it when clicked. */
export const getActiveSceneId = () => activeId;

export function useActiveSceneId(): SceneId {
  return useSyncExternalStore(
    (cb) => {
      activeListeners.add(cb);
      return () => activeListeners.delete(cb);
    },
    () => activeId,
    () => "desktop" as SceneId,
  );
}

/* One MediaQueryList per query, reused by every reader. Creating a new one on
   each snapshot read cost a style lookup per component per render, which added
   up on a Scene switch. */
const mqls = new Map<string, MediaQueryList>();
function mql(q: string) {
  let m = mqls.get(q);
  if (!m) {
    m = window.matchMedia(q);
    mqls.set(q, m);
  }
  return m;
}

export function useMedia(q: string, fallback = false) {
  return useSyncExternalStore(
    (cb) => {
      const m = mql(q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => mql(q).matches,
    () => fallback,
  );
}

export function useReducedMotion() {
  return useMedia("(prefers-reduced-motion: reduce)");
}

export function useIsDemo() {
  return useMedia("(max-width: 767px), (hover: none)");
}

const DEMO_INTERVAL = 4600;

export function SceneProvider({
  children,
  icons,
  wallpapers,
}: {
  children: ReactNode;
  icons: Record<string, string>;
  wallpapers: Partial<Record<SceneId, string>>;
}) {
  // "Your desktop" is the default hero state.
  const [sceneId, setSceneId] = useState<SceneId>("desktop");
  const [style, setStyleState] = useState<GlassStyle>("clear");
  const mode = useSyncExternalStore(
    (cb) => engine.subscribe(cb),
    () => engine.effective,
    () => "css" as GlassMode,
  );
  const reduced = useReducedMotion();
  const demo = useIsDemo();

  useEffect(() => {
    engine.start();
    // Round 17: every Scene's wallpaper is the owner's (public/wallpapers, wallImages.ts):
    // the engine draws the same file the hero shows, the Desktop's once its <picture> has
    // loaded, the Scenes' at idle (heroWalls.ts). A file named after a Scene directly in
    // public/wallpapers (page.tsx) still replaces that Scene's.
    if (Object.keys(wallpapers).length) engine.setWallpapers(wallpapers);
    prepareHeroWalls();
  }, [wallpapers]);

  useEffect(() => {
    engine.setReduced(reduced);
    if (reduced) engine.setMode("css");
  }, [reduced]);

  useEffect(() => {
    // Weak devices go straight to CSS glass.
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2;
    if (weak) engine.setMode("css");
  }, []);

  const styleRef = useRef(style);
  useEffect(() => {
    styleRef.current = style;
  }, [style]);

  /*
   * A Scene switch, in two steps, so the click answers at once:
   * 1. now: the controls that show the choice (useActiveSceneId), the page's
   *    colour tokens on the root (one style write, no layout reads) and the
   *    glass engine's crossfade;
   * 2. in a transition: the React state every section reads. It renders in
   *    interruptible slices after the next paint, so it never holds the frame
   *    that shows the click.
   * A picked wallpaper belongs to its Scene (lib/customWallpaper.ts): switching
   * Scene shows that Scene's own pick, so nothing is cleared here.
   */
  const pending = useRef(0);
  const setScene = useCallback((id: SceneId) => {
    // Already the Scene in hand (the wallpaper picker and the teaser re-send it
    // after a pick): nothing to do. Re-applying it restyled the whole page, the
    // largest part of a wallpaper click's INP. The phones-only loop is held by
    // the input events themselves.
    if (id === activeId) return;
    setActiveId(id);
    if (!autoSwitching) countScene(id);
    switchListeners.forEach((fn) => fn(id, autoSwitching));
    const next = SCENE_BY_ID[id];
    applySceneToRoot(next, { wall: true });
    // The glass crossfade starts with the page's tokens, in the frame after the
    // one that shows the click.
    requestAnimationFrame(() => requestAnimationFrame(() => activeId === id && engine.setScene(id)));
    // The page-wide update starts once the frame that shows the click has been
    // painted (a frame, then a task), so its commit never delays that paint.
    // Quick successive picks: only the last one renders.
    // Round 14: it waits one frame more, for the frame that restyles the page
    // with the new tokens (applySceneToRoot), so that restyle and the commit
    // (with the layout reads Framer Motion makes after it) never share a task.
    cancelAnimationFrame(pending.current);
    pending.current = requestAnimationFrame(() => {
      pending.current = requestAnimationFrame(() => {
        window.setTimeout(() => {
          if (activeId === id) startTransition(() => setSceneId(id));
        }, 0);
      });
    });
  }, []);

  const setStyle = useCallback((s: GlassStyle) => {
    setStyleState(s);
    engine.setStyle(s);
    // The glass style can change the ink: the root's tokens follow (React only writes them once, at mount).
    const sc = SCENE_BY_ID[activeId];
    applySceneToRoot(sc);
  }, []);

  // Alt + 1 to SCENE_COUNT. e.code keeps it working with Option on a Mac keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      if (!m) return;
      e.preventDefault();
      // Alt + a Scene's key; Alt + 0 goes back to your desktop.
      if (m[1] === "0") return setScene("desktop");
      const target = SCENES.find((s) => s.key === Number(m[1]));
      if (target) setScene(target.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setScene]);

  // On phones there is no hotkey: play the scenes as a loop. Any pointer, touch,
  // wheel or key input pauses it at once; after IDLE_MS with no input it plays
  // on from the Scene on screen. Reduced motion: no loop at all.
  useEffect(() => {
    if (!demo || reduced) return;
    let lastInput = -Infinity;
    let timer: number | undefined;
    const schedule = (ms: number) => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(step, ms);
    };
    const step = () => {
      timer = undefined;
      const quiet = performance.now() - lastInput;
      if (quiet < IDLE_MS) return schedule(IDLE_MS - quiet);
      if (document.hidden || window.scrollY > window.innerHeight * 0.8 || edit.get().editing || isWallpaperPickerOpen()) return schedule(DEMO_INTERVAL);
      const i = ALL_SCENES.findIndex((s) => s.id === activeId);
      autoSwitching = true;
      setScene(ALL_SCENES[(i + 1) % ALL_SCENES.length].id);
      autoSwitching = false;
      schedule(DEMO_INTERVAL);
    };
    const onInput = () => {
      lastInput = performance.now();
      // Pushed back at once, so a Scene never changes under a finger.
      schedule(IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "touchstart", "wheel"] as const;
    for (const t of events) window.addEventListener(t, onInput, { passive: true, capture: true });
    // Round 25 (owner, cold load in a background tab): the loop's clock starts when the page is
    // first seen. A tab opened in the background ran its wait while hidden and switched the Scene
    // right as it came to the front, over the first frames; now the first Scene gets its full turn.
    const onShow = () => {
      if (!document.hidden) schedule(DEMO_INTERVAL);
    };
    document.addEventListener("visibilitychange", onShow);
    schedule(DEMO_INTERVAL);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      for (const t of events) window.removeEventListener(t, onInput, { capture: true });
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [demo, reduced, setScene]);

  const scene = SCENE_BY_ID[sceneId];
  // Round 17c: the sections' "near" flags and heights, kept by observers from idle time
  // on, so a Scene switch parks from them with no layout read.
  useEffect(() => whenIdle(watchSections, -1), []);
  const value = useMemo<Ctx>(
    () => ({
      scene,
      setScene,
      style,
      setStyle,
      mode,
      reduced,
      demo,
      ink: inkFor(scene, style),
      icons,
    }),
    [scene, setScene, style, setStyle, mode, reduced, demo, icons],
  );
  const flags = useMemo<Flags>(() => ({ setScene, style, setStyle, mode, reduced, demo, icons }), [setScene, style, setStyle, mode, reduced, demo, icons]);

  return (
    <FlagsCtx.Provider value={flags}>
      <SceneCtx.Provider value={value}>{children}</SceneCtx.Provider>
    </FlagsCtx.Provider>
  );
}

/**
 * Whether the live readings inside this part of the page should update. A
 * scope that is far off screen sets it to false, so its clocks stop
 * re-rendering every second until it comes near again.
 */
export const LiveContext = createContext(true);
const noSubscribe = () => () => {};

/* A one-second ticker that only re-renders the components that read it. */

let tick = 0;
let tickTimer: number | undefined;
const tickListeners = new Set<() => void>();

function subscribeTick(cb: () => void) {
  tickListeners.add(cb);
  if (tickTimer === undefined) {
    tickTimer = window.setInterval(() => {
      if (document.hidden) return;
      tick++;
      tickListeners.forEach((fn) => fn());
    }, 1000);
  }
  return () => {
    tickListeners.delete(cb);
    if (!tickListeners.size && tickTimer !== undefined) {
      window.clearInterval(tickTimer);
      tickTimer = undefined;
    }
  };
}

/** Seconds since the page loaded. Starts at 0 on server and client. */
export function useTick() {
  const live = useContext(LiveContext);
  return useSyncExternalStore(
    live ? subscribeTick : noSubscribe,
    () => tick,
    () => 0,
  );
}

/*
 * The sample moment. Every clock, date, calendar "Now" marker, sun bar and
 * countdown on the site reads this one time, the moment the Figma file shows:
 * Saturday 5 December 2026, 21:27 in New York. It ticks forward from page load
 * so the clocks feel alive. KD-467: the hero and the dock in "Try the dock here" show the
 * visitor's own time instead (RealClock, below); every picture below the hero keeps this one.
 *
 * The Date carries New York's wall-clock fields as local fields, so getHours(),
 * getDate() and toLocaleDateString() (with no timeZone) read 21:27, Sat 5 Dec,
 * wherever the visitor is. For other cities use sampleInstant(), which turns it
 * into the real instant (New York is UTC-5 in December).
 */
export const SAMPLE_START = new Date(2026, 11, 5, 21, 27, 0);
const NY_UTC_OFFSET_H = 5;
let sampleOrigin = -1;
function sampleDate() {
  if (sampleOrigin < 0) sampleOrigin = performance.now();
  return new Date(SAMPLE_START.getTime() + (performance.now() - sampleOrigin));
}
/** The real instant of a sample-clock Date, for formatting other time zones with Intl. */
export function sampleInstant(d: Date) {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + NY_UTC_OFFSET_H, d.getMinutes(), d.getSeconds()));
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (n: number) => String(n).padStart(2, "0");

/**
 * KD-467 (owner, 26 Dec): the hero shows the visitor's own time and date. Its clocks (the clock card, the
 * dock, the Island, the clock and calendar flyouts, in every Scene) and the dock a visitor can use in
 * "Try the dock here" sit inside <RealClock>, and read the device's time in 12 or 24 hours as the
 * visitor's system formats it. Everything else (the pictures below the hero) keeps the sample moment,
 * so all sample data agrees. On the server and during hydration the hooks return null in both modes:
 * a real-time part keeps its space and shows nothing until the first client tick (useClock().pending).
 */
export type ClockMode = "sample" | "real";
const ClockModeContext = createContext<ClockMode>("sample");
export function RealClock({ children }: { children: ReactNode }) {
  return <ClockModeContext.Provider value="real">{children}</ClockModeContext.Provider>;
}
/** The sample clock again, for a picture inside the hero's tree (the Scenes stage is mounted in the hero on desktop). */
export function SampleClock({ children }: { children: ReactNode }) {
  return <ClockModeContext.Provider value="sample">{children}</ClockModeContext.Provider>;
}
export function useClockMode(): ClockMode {
  return useContext(ClockModeContext);
}

/** Whether the visitor's system writes the time in 12 hours (its locale's hour cycle); false on the server. */
let h12Cache: boolean | null = null;
export function systemUses12h(): boolean {
  if (h12Cache === null) {
    try {
      const o = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions();
      h12Cache = o.hourCycle ? o.hourCycle === "h12" || o.hourCycle === "h11" : !!o.hour12;
    } catch {
      h12Cache = false;
    }
  }
  return h12Cache;
}

/** 12 hours when the real clock is on and the visitor's system uses them; the sample clock is always 24. */
export function useHour12(): boolean {
  const mode = useContext(ClockModeContext);
  const h12 = useSyncExternalStore(noSubscribe, systemUses12h, () => false);
  return mode === "real" && h12;
}

/** "14:00" as the visitor's system writes it ("2:00 PM" in 12 hours). */
export function formatHM(hhmm: string, h12: boolean): string {
  if (!h12) return hhmm;
  const h = Number(hhmm.slice(0, 2));
  return `${h % 12 || 12}:${hhmm.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
}

/** Every 24-hour time in a line ("Quiet until 08:00") as the visitor's system writes it; unchanged in 24 hours. */
export function timesIn(text: string, h12: boolean): string {
  return h12 ? text.replace(/\b([01]\d|2[0-3]):[0-5]\d\b/g, (t) => formatHM(t, true)) : text;
}

/** A clock Date as display strings ("Saturday 5 December", "Sat 5 Dec", "21:27" or "9:27 PM"); the sample moment when null. */
export function clockParts(d: Date | null, h12 = false) {
  const x = d ?? SAMPLE_START;
  const hm = h12 ? `${x.getHours() % 12 || 12}:${two(x.getMinutes())}` : `${two(x.getHours())}:${two(x.getMinutes())}`;
  const ampm = h12 ? (x.getHours() < 12 ? "AM" : "PM") : "";
  return {
    date: `${WEEKDAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()]}`,
    short: `${WEEKDAYS[x.getDay()].slice(0, 3)} ${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)}`,
    time: ampm ? `${hm} ${ampm}` : hm,
    /** The hours and minutes alone ("9:27"), and "AM" or "PM" in 12 hours ("" in 24). */
    hm,
    ampm,
    mins: x.getHours() * 60 + x.getMinutes(),
    /** The dock Clock's two date lines ("Sat", "5 Dec"); Text/Caps sets them in capitals. */
    day: WEEKDAYS[x.getDay()].slice(0, 3),
    dayMonth: `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)}`,
    /** The Clock flyout's header ("Saturday", "5 December 2026"). */
    weekday: WEEKDAYS[x.getDay()],
    dayMonthYear: `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`,
  };
}

let nowCache: { tick: number; d: Date } | null = null;
function nowSnapshot() {
  if (!nowCache || nowCache.tick !== tick) nowCache = { tick, d: sampleDate() };
  return nowCache.d;
}
/** KD-467: the device's own time, read once per tick (tests pin it with Playwright's clock). */
let realCache: { tick: number; d: Date } | null = null;
function realSnapshot() {
  if (!realCache || realCache.tick !== tick) realCache = { tick, d: new Date() };
  return realCache.d;
}
const noDate = () => null;

/** The clock of this part of the page (the sample clock, or the visitor's own inside <RealClock>), or null on the server and during hydration. */
export function useNow(): Date | null {
  const live = useContext(LiveContext);
  const real = useContext(ClockModeContext) === "real";
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, real ? realSnapshot : nowSnapshot, noDate);
}


let minuteCache: { key: number; d: Date | null } = { key: -1, d: null };
function minuteSnapshot() {
  const d = nowSnapshot();
  const key = Math.floor(d.getTime() / 60000);
  if (minuteCache.key !== key) minuteCache = { key, d };
  return minuteCache.d;
}
let realMinuteCache: { key: number; d: Date | null } = { key: -1, d: null };
function realMinuteSnapshot() {
  const d = realSnapshot();
  const key = Math.floor(d.getTime() / 60000);
  if (realMinuteCache.key !== key) realMinuteCache = { key, d };
  return realMinuteCache.d;
}

/** The time, changing once a minute (for readings that show no seconds), only while its LiveContext is on. */
export function useMinuteLive(): Date | null {
  const live = useContext(LiveContext);
  const real = useContext(ClockModeContext) === "real";
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, real ? realMinuteSnapshot : minuteSnapshot, noDate);
}

/** Like useNow, but only ticks while its LiveContext is on. */
export function useNowLive(): Date | null {
  const live = useContext(LiveContext);
  const real = useContext(ClockModeContext) === "real";
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, real ? realSnapshot : nowSnapshot, noDate);
}

/**
 * KD-467: a clock reading for display: the minute, its strings in the visitor's 12 or 24 hours, and
 * `pending` while a real clock has no time yet (server, hydration): keep the space, show nothing.
 */
export function useClock() {
  const now = useMinuteLive();
  const real = useContext(ClockModeContext) === "real";
  const h12 = useHour12();
  return { now, p: clockParts(now, h12), h12, real, pending: real && !now };
}

let msCache = { tick: -1, ms: 0 };
function msSnapshot() {
  if (msCache.tick !== tick) msCache = { tick, ms: Date.now() };
  return msCache.ms;
}

/** Real milliseconds now (for timers and progress, not for showing a time), refreshed every second; 0 on the server and during hydration. */
export function useNowMs(): number {
  const live = useContext(LiveContext);
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, msSnapshot, () => 0);
}

/**
 * Round 15 (the Scene switch's long task): the Scene, `frames` animation frames
 * after the page has it, in a commit of its own. Parts of the hero with a lot to
 * swap (the dock, the Island) take the new Scene this way, so their commits, each
 * with Framer Motion's layout reads, don't add up to one long task with the page's.
 */
export function useLaggedScene(frames: number): Scene {
  const { scene } = useScene();
  const [id, setId] = useState(scene.id);
  useEffect(() => {
    if (id === scene.id) return;
    let raf = 0;
    let left = frames;
    const tick = () => {
      if (--left > 0) raf = requestAnimationFrame(tick);
      else startTransition(() => setId(scene.id));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scene.id, id, frames]);
  return SCENE_BY_ID[id];
}

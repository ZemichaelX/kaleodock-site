"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { IDLE_MS } from "./autoTour";
import { edit } from "./editMode";
import { clearCustomWallpaper } from "./customWallpaper";
import { engine, type GlassMode } from "./glass/engine";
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

const SceneCtx = createContext<Ctx | null>(null);

export function useScene() {
  const c = useContext(SceneCtx);
  if (!c) throw new Error("useScene outside provider");
  return c;
}

/** The Scene context if there is one (the home page), or null (legal pages, /widgets without a provider). */
export function useSceneOptional() {
  return useContext(SceneCtx);
}

export function useMedia(q: string, fallback = false) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(q).matches,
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
    engine.setWallpapers(wallpapers);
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

  const setScene = useCallback((id: SceneId, opts?: { fromUser?: boolean }) => {
    if (opts?.fromUser !== false) {
      // Picking a Scene brings back its own wallpaper: in the app each Scene carries one.
      // (The phones-only loop below sets the Scene directly, so it keeps a picked wallpaper.)
      clearCustomWallpaper();
    }
    setSceneId(id);
    engine.setScene(id);
  }, []);

  const setStyle = useCallback((s: GlassStyle) => {
    setStyleState(s);
    engine.setStyle(s);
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
      if (document.hidden || window.scrollY > window.innerHeight * 0.8 || edit.get().editing) return schedule(DEMO_INTERVAL);
      setSceneId((cur) => {
        const i = ALL_SCENES.findIndex((s) => s.id === cur);
        const next = ALL_SCENES[(i + 1) % ALL_SCENES.length].id;
        engine.setScene(next);
        return next;
      });
      schedule(DEMO_INTERVAL);
    };
    const onInput = () => {
      lastInput = performance.now();
      // Pushed back at once, so a Scene never changes under a finger.
      schedule(IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "touchstart", "wheel"] as const;
    for (const t of events) window.addEventListener(t, onInput, { passive: true, capture: true });
    schedule(DEMO_INTERVAL);
    return () => {
      for (const t of events) window.removeEventListener(t, onInput, { capture: true });
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [demo, reduced]);

  const scene = SCENE_BY_ID[sceneId];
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

  return <SceneCtx.Provider value={value}>{children}</SceneCtx.Provider>;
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

let nowCache: { tick: number; d: Date } | null = null;
function nowSnapshot() {
  if (!nowCache || nowCache.tick !== tick) nowCache = { tick, d: new Date() };
  return nowCache.d;
}

/** Real wall-clock time, or null on the server and during hydration. */
export function useNow(): Date | null {
  const live = useContext(LiveContext);
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, nowSnapshot, () => null);
}


let minuteCache: { key: number; d: Date | null } = { key: -1, d: null };
function minuteSnapshot() {
  const d = nowSnapshot();
  const key = Math.floor(d.getTime() / 60000);
  if (minuteCache.key !== key) minuteCache = { key, d };
  return minuteCache.d;
}

/** The time, changing once a minute (for readings that show no seconds), only while its LiveContext is on. */
export function useMinuteLive(): Date | null {
  const live = useContext(LiveContext);
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, minuteSnapshot, () => null);
}

/** Like useNow, but only ticks while its LiveContext is on. */
export function useNowLive(): Date | null {
  const live = useContext(LiveContext);
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, nowSnapshot, () => null);
}

let msCache = { tick: -1, ms: 0 };
function msSnapshot() {
  if (msCache.tick !== tick) msCache = { tick, ms: Date.now() };
  return msCache.ms;
}

/** Milliseconds now, refreshed every second; 0 on the server and during hydration. */
export function useNowMs(): number {
  const live = useContext(LiveContext);
  return useSyncExternalStore(live ? subscribeTick : noSubscribe, msSnapshot, () => 0);
}

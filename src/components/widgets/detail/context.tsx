"use client";

/**
 * DetailInteractive: what makes a widget face work in the detail view (round 16,
 * Figma "Widgets - Detail - Interactions" 452:25591).
 *
 * A face is drawn once, for every host. In a /widgets card it is a picture; inside
 * <DetailProvider> the frame's parts read this context and become controls:
 *
 *   Toggle      a switch (role="switch"), Space or click flips it
 *   Check       a checkbox (role="checkbox"); the row's text dims and strikes through
 *   Segmented   a radio group, arrow keys move
 *   Slider      drags with the pointer, arrow keys 2%, Page keys 10%, Home and End
 *   Progress    the track's progress: moves while the widget runs, drags to scrub
 *   IconButton  `accent` is the one primary action: it plays and pauses the widget's run
 *   Ring        on a countdown it is the pause button (hover shows Pause, Space works)
 *   Liquid      tilts on a damped spring while the widget is dragged (battery slosh)
 *   Text, Hero, RingValue, Small, Chip
 *               a sample string the behaviour names (the timer's "12:30") shows its
 *               live value instead
 *   useDetailState
 *               a face's own sample state (the File shelf's list), kept while the
 *               view switches size and dropped when it closes
 *
 * Everything is sample data in React state: nothing touches the PC, nothing goes to
 * the network or to storage, and the provider is keyed by widget, so closing the
 * view or switching widget drops it all. The per-widget behaviours are in
 * BEHAVIOURS below; a widget without one still gets working switches, checks and
 * tabs, and hover and pressed states.
 */

import { useSpring as useMotionSpring, type MotionValue } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/* ---------- Behaviours ---------- */

/** A widget's run: a countdown, a count-up or a track, in seconds. */
export type RunSpec = {
  kind: "down" | "up" | "track";
  /** Where the sample starts (the face's sample value). */
  from: number;
  /** The whole length: a timer's 20:00, a track's 3:34. */
  total?: number;
  /** Ticks in tenths (a stopwatch). */
  tenths?: boolean;
  /** Round 35: starts stopped (a recorder waits for its button). */
  idle?: boolean;
  /** Round 35: a recorder's button: the face's own glyph at rest, Stop while it counts. */
  record?: boolean;
};

export type RunState = { value: number; running: boolean; total?: number };

export type Behaviour = {
  run?: RunSpec;
  /** Sample strings in the face, mapped to what they show now. */
  text?: (s: RunState) => Record<string, string>;
  /** The widget can be picked up and dragged on the wallpaper; its Liquid sloshes. */
  slosh?: boolean;
  /** The first "Try it here" line: what works on this widget. */
  hint?: string;
  /** The same, short, for the phone sheet. */
  tap?: string;
};

const mmss = (s: number) => {
  const t = Math.max(0, Math.ceil(s - 1e-6));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};
const mss = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};
const watch = (s: number) => {
  const t = Math.max(0, Math.floor(s * 10)) / 10;
  const m = Math.floor(t / 60);
  return `${String(m).padStart(2, "0")}:${(t - m * 60).toFixed(1).padStart(4, "0")}`;
};

/** What works per widget, from the board's rows (Volume, Timer, To-dos, Play and pause, Battery). */
export const BEHAVIOURS: Record<string, Behaviour> = {
  Timer: {
    run: { kind: "down", from: 750, total: 1200 },
    text: ({ value, running }) => ({ "12:30": mmss(value), "of 20:00": running ? "of 20:00" : "Paused" }),
    hint: "Click the ring or Pause to stop the countdown, and again to carry on. Space works too.",
    tap: "Tap the ring to pause. Nothing here touches your PC.",
  },
  Stopwatch: {
    run: { kind: "up", from: 221.6, tenths: true },
    text: ({ value, running }) => ({ "03:41.6": watch(value), Running: running ? "Running" : "Paused" }),
    hint: "Pause and start the stopwatch. Space works on the button.",
    tap: "Tap pause to stop the clock. Nothing here touches your PC.",
  },
  "To-dos": {
    hint: "Tick a to-do. The text dims and strikes through. Tab to a row, Space ticks.",
    tap: "Tap a to-do to tick it. Nothing here touches your PC.",
  },
  "Now playing": {
    run: { kind: "track", from: 71, total: 214 },
    text: ({ value }) => ({ "1:11": mss(value) }),
    hint: "Play, pause and drag the progress bar. No sound plays.",
    tap: "Tap play or pause, drag the bar. No sound plays.",
  },
  Volume: {
    hint: "Drag a slider, or use the arrow keys: 2% a press, Page keys 10%. Your PC does not change.",
    tap: "Drag a slider. Your PC does not change.",
  },
  // 2026-12-16: the face takes real drops in the detail view (faces/utilities.tsx, FileShelf).
  // Only each file's name, size and type are read, into React state; never its contents.
  "File shelf": {
    hint: "Drop files from your desktop onto it. Nothing is uploaded: the names stay in this page and go when you close it. On L, X removes a file and Clear all empties it.",
    tap: "On Large, tap a file's X or Clear all. Nothing is uploaded or kept.",
  },
  // Round 35: coming soon (Figma 937:43850). Record counts up under the button; no microphone,
  // nothing is recorded or kept.
  "Voice memo": {
    run: { kind: "up", from: 0, idle: true, record: true },
    text: ({ value, running }): Record<string, string> => (running || value > 0 ? { Record: mss(value) } : {}),
    hint: "On Medium, press record: the time counts up under the button, and pressing again stops it. Nothing is recorded: the microphone stays off.",
    tap: "On Medium, tap record to start and stop. Nothing is recorded.",
  },
  Battery: {
    slosh: true,
    hint: "Pick the widget up and drag it. The liquid lags and settles when you let go.",
    tap: "Drag the widget to slosh the liquid. Nothing here touches your PC.",
  },
};

/* ---------- Context ---------- */

export type Run = RunState & { kind: RunSpec["kind"]; record?: boolean; toggle: () => void; seek: (s: number) => void };

export type DetailApi = {
  /** True inside the detail view: parts are controls. False everywhere else. */
  on: boolean;
  /** prefers-reduced-motion: states change instantly, nothing sloshes. */
  reduced: boolean;
  /** The widget's run (timer, stopwatch, track), or null. */
  run: Run | null;
  /** A sample string's live value, or undefined to keep it. */
  text: (s: string) => string | undefined;
  /** Shared values by key: a Slider writes one, a face's number reads it (useBound). */
  values: Record<string, number>;
  setValue: (k: string, v: number) => void;
  /** The battery liquid's tilt in degrees, on a spring (stiffness 260, damping 14). Null where nothing sloshes. */
  tilt: MotionValue<number> | null;
  /** A face's own sample state by key (useDetailState), kept across sizes. */
  store: Record<string, unknown>;
  setStore: (k: string, v: (prev: unknown) => unknown) => void;
};

const OFF: DetailApi = { on: false, reduced: false, run: null, text: () => undefined, values: {}, setValue: () => {}, tilt: null, store: {}, setStore: () => {} };

export const DetailInteractive = createContext<DetailApi>(OFF);
/** The detail view's state for a part or a face. `on` is false outside the detail view. */
export const useDetail = () => useContext(DetailInteractive);

/** A shared value: what a bound Slider holds now, or `initial` (always `initial` outside the detail view). */
export function useBound(key: string | undefined, initial: number) {
  const d = useDetail();
  return key && d.on && key in d.values ? d.values[key] : initial;
}

/**
 * A face's own state in the detail view (2026-12-16, the File shelf's list): kept in the
 * provider, so it lasts while the view switches size and goes when the view closes or
 * switches widget. Outside the detail view it is plain local state.
 */
export function useDetailState<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const d = useDetail();
  const [local, setLocal] = useState(initial);
  const { on, store, setStore } = d;
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      if (!on) return setLocal(next);
      setStore(key, (prev) => (typeof next === "function" ? (next as (p: T) => T)(prev === undefined ? initial : (prev as T)) : next));
    },
    // `initial` is the face's constant sample.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, key, setStore],
  );
  if (!on) return [local, set];
  return [key in store ? (store[key] as T) : initial, set];
}

/**
 * Round 25 (widget sizing): a host's own live values for a face's sample strings, outside
 * the detail view. A Scene desk draws the catalogue face (the Figma component) and swaps
 * its sample clock, focus timer and song for the live ones the dock and the Island show,
 * so the desk keeps the catalogue's sizes without a second drawing of the widget. The
 * parts stay pictures: only text changes.
 */
export const SampleText = createContext<Record<string, string> | null>(null);

/** A sample string swapped for its live value in the detail view, or for the host's (SampleText). */
export function useLiveText<T>(children: T): T | string {
  const d = useDetail();
  const host = useContext(SampleText);
  if (typeof children !== "string") return children;
  if (d.on) return d.text(children) ?? children;
  return host?.[children] ?? children;
}

/** Battery slosh: spring stiffness 260, damping 14, at most 18 degrees either way. */
export const SLOSH = { stiffness: 260, damping: 14, max: 18 } as const;

/**
 * The detail view's state for one widget. Key it by the widget's name so a new
 * widget starts fresh; unmounting it (closing the view) drops everything.
 */
export function DetailProvider({ name, reduced, children }: { name: string; reduced: boolean; children: ReactNode }) {
  const b = BEHAVIOURS[name];
  const spec = b?.run;
  const [run, setRun] = useState<RunState | null>(() => (spec ? { value: spec.from, running: !spec.idle, total: spec.total } : null));
  const [values, setValues] = useState<Record<string, number>>({});
  const [store, setStoreMap] = useState<Record<string, unknown>>({});
  const tilt = useMotionSpring(0, { stiffness: SLOSH.stiffness, damping: SLOSH.damping });

  // The clock: real elapsed time, so a slow tick never drifts. Only while running.
  const base = useRef<{ at: number; v: number } | null>(null);
  const now = useRef(run);
  useEffect(() => {
    now.current = run;
  });
  const running = run?.running ?? false;
  useEffect(() => {
    if (!spec || !running) {
      base.current = null;
      return;
    }
    base.current = { at: performance.now(), v: now.current?.value ?? spec.from };
    const id = window.setInterval(
      () => {
        const t = performance.now();
        const b0 = base.current;
        if (!b0) return;
        const dt = (t - b0.at) / 1000;
        setRun((r) => {
          if (!r || !r.running) return r;
          if (spec.kind === "down") {
            const v = Math.max(0, b0.v - dt);
            return v <= 0 ? { ...r, value: 0, running: false } : { ...r, value: v };
          }
          if (spec.kind === "track") {
            const v = b0.v + dt;
            // The sample track loops: at the end it starts over.
            if (v >= (spec.total ?? Infinity)) {
              base.current = { at: t, v: 0 };
              return { ...r, value: 0 };
            }
            return { ...r, value: v };
          }
          return { ...r, value: b0.v + dt };
        });
      },
      spec.tenths ? 100 : 250,
    );
    return () => window.clearInterval(id);
  }, [spec, running]);

  const toggle = useCallback(() => {
    setRun((r) => {
      if (!r || !spec) return r;
      // A finished countdown starts over from the full time.
      if (!r.running && spec.kind === "down" && r.value <= 0) return { ...r, value: spec.total ?? spec.from, running: true };
      return { ...r, running: !r.running };
    });
  }, [spec]);
  const seek = useCallback(
    (s: number) => {
      setRun((r) => {
        if (!r || !spec) return r;
        const v = Math.max(0, Math.min(spec.total ?? s, s));
        base.current = { at: performance.now(), v };
        return { ...r, value: v };
      });
    },
    [spec],
  );
  const setValue = useCallback((k: string, v: number) => setValues((m) => (m[k] === v ? m : { ...m, [k]: v })), []);
  const setStore = useCallback((k: string, v: (prev: unknown) => unknown) => setStoreMap((m) => ({ ...m, [k]: v(m[k]) })), []);

  const map = useMemo(() => (run && b?.text ? b.text(run) : null), [run, b]);
  const api = useMemo<DetailApi>(
    () => ({
      on: true,
      reduced,
      run: run && spec ? { ...run, kind: spec.kind, record: spec.record, toggle, seek } : null,
      text: (s) => map?.[s],
      values,
      setValue,
      tilt: b?.slosh && !reduced ? tilt : null,
      store,
      setStore,
    }),
    [reduced, run, spec, toggle, seek, map, values, setValue, b, tilt, store, setStore],
  );
  return <DetailInteractive.Provider value={api}>{children}</DetailInteractive.Provider>;
}

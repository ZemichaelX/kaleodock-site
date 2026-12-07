"use client";

import { useSyncExternalStore } from "react";

/**
 * Live state shared by every copy of a widget (the dock, the Island and the
 * Widgets section), so starting the pomodoro in one place starts it everywhere.
 */

type Store<T> = { get: () => T; set: (next: T | ((prev: T) => T)) => void; subscribe: (fn: () => void) => () => void };

function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      value = typeof next === "function" ? (next as (p: T) => T)(value) : next;
      listeners.forEach((fn) => fn());
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/*
 * Pomodoro: 25 minute focus blocks. Starts running from 18:24 of 25 min (the
 * Figma sample) so the demo is alive. It never shows 00:00 or "0 min": a
 * running block that reaches its end rolls straight into the next 25 minute
 * block (25:00, 24:59, ...), and a paused or stored value is never below 1 s.
 */

export const POMODORO_LENGTH = 25 * 60;
/** The Figma sample: 18:24 left of 25 min, round 2. */
export const POMODORO_SAMPLE_LEFT = 18 * 60 + 24;

type Pomodoro = { running: boolean; /** seconds left when paused */ left: number; /** ms timestamp when it ends, while running */ endsAt: number; session: number };

export const pomodoroStore = createStore<Pomodoro>({ running: true, left: POMODORO_SAMPLE_LEFT, endsAt: 0, session: 2 });

let pomodoroArmed = false;
/** Called on the client once, so the countdown starts from page load. */
export function armPomodoro() {
  if (pomodoroArmed) return;
  pomodoroArmed = true;
  pomodoroStore.set((p) => (p.running ? { ...p, endsAt: Date.now() + p.left * 1000 } : p));
}

/** Seconds left, 1 to POMODORO_LENGTH: whole seconds rounded up, and a finished block loops to a fresh one. */
export function pomodoroLeft(p: Pomodoro, now: number) {
  if (!p.running || !p.endsAt) return Math.min(POMODORO_LENGTH, Math.max(1, Math.ceil(p.left)));
  const secs = (p.endsAt - now) / 1000;
  // A stale "now" (a paused LiveContext) can sit before the start: never above the block length.
  if (secs > 0) return Math.min(POMODORO_LENGTH, Math.ceil(secs));
  const into = -secs % POMODORO_LENGTH;
  return Math.max(1, Math.ceil(POMODORO_LENGTH - into));
}

export const pomodoro = {
  toggle() {
    pomodoroStore.set((p) => {
      const now = Date.now();
      if (p.running) return { ...p, running: false, left: pomodoroLeft(p, now), endsAt: 0 };
      const left = p.left > 0 ? Math.min(POMODORO_LENGTH, p.left) : POMODORO_LENGTH;
      return { ...p, running: true, left, endsAt: now + left * 1000 };
    });
  },
  reset() {
    pomodoroStore.set((p) => ({ ...p, running: false, left: POMODORO_LENGTH, endsAt: 0 }));
  },
};

/* Music: a small made-up queue with a real moving position. */

export const QUEUE = [
  { title: "Low Tide Study", artist: "Mara Ilse", length: 214, art: ["#9CC9B8", "#F1C79E", "#3E7D6E"] },
  { title: "Afterburn", artist: "Kilns", length: 187, art: ["#FF6A3D", "#3A0E14", "#FFB36B"] },
  { title: "Overpass", artist: "Night Bus Club", length: 242, art: ["#C6F24E", "#0E3B33", "#2FD1A8"] },
  { title: "Paper Lanterns", artist: "Soft Harbor", length: 231, art: ["#FFC48C", "#C4566B", "#FFE6C4"] },
  { title: "Rain on Tin", artist: "Small Hours", length: 305, art: ["#2B3A5E", "#E3A256", "#0D1220"] },
] as const;

type Music = { playing: boolean; index: number; /** position in seconds when paused */ pos: number; /** ms timestamp when position 0 was, while playing */ startedAt: number };

export const musicStore = createStore<Music>({ playing: true, index: 0, pos: 71, startedAt: 0 });

let musicArmed = false;
export function armMusic() {
  if (musicArmed) return;
  musicArmed = true;
  musicStore.set((m) => (m.playing ? { ...m, startedAt: Date.now() - m.pos * 1000 } : m));
}

export function musicPosition(m: Music, now: number) {
  const len = QUEUE[m.index].length;
  if (!m.playing || !m.startedAt || !now) return Math.min(m.pos, len);
  return Math.min(len, (now - m.startedAt) / 1000);
}

export const music = {
  toggle() {
    musicStore.set((m) => {
      const now = Date.now();
      if (m.playing) return { ...m, playing: false, pos: musicPosition(m, now), startedAt: 0 };
      return { ...m, playing: true, startedAt: now - m.pos * 1000 };
    });
  },
  /** Jump to a track; keeps playing state. */
  skip(delta: number) {
    musicStore.set((m) => {
      const index = (m.index + delta + QUEUE.length) % QUEUE.length;
      return { ...m, index, pos: 0, startedAt: m.playing ? Date.now() : 0 };
    });
  },
  /** For scenes: show that scene's track without changing play state. */
  select(index: number) {
    musicStore.set((m) => (m.index === index ? m : { ...m, index, pos: 40, startedAt: m.playing ? Date.now() - 40_000 : 0 }));
  },
};

/** Moves to the next track when one ends. Call from a ticking component. */
export function advanceIfEnded(now: number) {
  const m = musicStore.get();
  if (m.playing && m.startedAt && musicPosition(m, now) >= QUEUE[m.index].length) music.skip(1);
}

/* Todos */

export const todoStore = createStore([
  { id: 1, text: "Outline section 3.2", done: true },
  { id: 2, text: "Pull quotes from the interviews", done: true },
  { id: 3, text: "Draft 1,200 words", done: false },
  { id: 4, text: "Send to Dr. Okafor by Friday", done: false },
  { id: 5, text: "Book the library room", done: false },
]);

export function toggleTodo(id: number) {
  todoStore.set((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
}

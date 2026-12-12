"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Round 25: one clock for every animated card in "More than a taskbar".
 *
 * Each card is a short loop of steps (a duration per step). The clock is one
 * setTimeout chain for all of them: it sleeps until the next card is due,
 * advances every card that is due, and sleeps again. A step is written as
 * `data-mtt-step` on the card's picture well; the card's CSS (cards.css) moves
 * its pieces with transform and opacity from there. Three cards (Scenes,
 * Island, Control Center) also take the step as React state, because they run
 * the real parts.
 *
 * Cards take turns, one at a time. A card runs only while it is on screen
 * (one IntersectionObserver for all), the tab is visible, and it has the turn.
 * On phones (under 768px) the most visible card has it, for as long as it stays
 * the most visible. From 768px the turn goes round the cards on screen in grid
 * order: it passes on when a card's loop is back at its rest state, or, for a
 * card that can rest on any step (Scenes, Island), after about six seconds. A
 * paused card keeps its step and the time left in it, and goes on from there.
 *
 * Why one at a time on wide screens too: nearly every step moves something on
 * or under glass, and the compositor redraws that glass's blur every frame it
 * moves. Seven loops at once (or even two) kept it busy all the time and, with
 * the CPU slowed 4x, added long frames (round 25 measurements in
 * docs/review/round-25/feature-cards); one at a time measured the same as the
 * still cards. Under reduced motion nothing registers: each card shows its
 * still state.
 */

/** How many cards play at once (from 768px; phones always one), and how long a card that can rest anywhere keeps its turn. */
const TURNS = 1;
const TURN_MS = 6000;

type Entry = {
  el: Element;
  durs: readonly number[];
  /** The card can end its turn on any step (otherwise only back at step 0). */
  restAnywhere: boolean;
  step: number;
  /** When the current step ends (performance.now()), while running. */
  due: number;
  /** Time left in the current step, while paused. */
  left: number;
  ratio: number;
  running: boolean;
  started: boolean;
  /** Has a turn (from 768px); how long it has played in this turn. */
  turn: boolean;
  played: number;
  set: (step: number) => void;
};

const entries: Entry[] = [];
let io: IntersectionObserver | null = null;
let phoneMq: MediaQueryList | null = null;
let timer = 0;
/** The last card given a turn, for round robin in grid order. */
let last = -1;

const onScreen = (e: Entry) => e.ratio > 0 && document.visibilityState === "visible";

/** The card a phone runs: the most visible one, the first of equals. */
function lead(): Entry | null {
  let best: Entry | null = null;
  for (const e of entries) if (onScreen(e) && (!best || e.ratio > best.ratio + 0.01)) best = e;
  return best;
}

/** Hands out turns from 768px: keeps the ones still on screen, then the next cards on screen in grid order. */
function deal() {
  let held = 0;
  for (const e of entries) {
    if (e.turn && !onScreen(e)) e.turn = false;
    if (e.turn) held++;
  }
  for (let k = 1; k <= entries.length && held < TURNS; k++) {
    const i = (last + k) % entries.length;
    const e = entries[i];
    if (e.turn || !onScreen(e)) continue;
    e.turn = true;
    e.played = 0;
    // Back at rest from an earlier turn: start moving soon, not after a whole rest step.
    if (e.started && e.step === 0) e.left = Math.min(e.left, 500);
    last = i;
    held++;
  }
}

function sync() {
  const now = performance.now();
  const phone = !!phoneMq?.matches;
  const only = phone ? lead() : null;
  if (!phone) deal();
  for (const e of entries) {
    const run = phone ? e === only : e.turn;
    if (run && !e.running) {
      e.running = true;
      // data-mtt-run: the card is playing (cards.css shows its pointer only then).
      e.el.setAttribute("data-mtt-run", "");
      if (!e.started) {
        // The first run starts the loop at step 0 (until then the card shows its rest state).
        e.started = true;
        e.set(0);
      }
      e.due = now + e.left;
    } else if (!run && e.running) {
      e.running = false;
      e.el.removeAttribute("data-mtt-run");
      e.left = Math.max(0, e.due - now);
    }
  }
  arm();
}

function arm() {
  window.clearTimeout(timer);
  let next = Infinity;
  for (const e of entries) if (e.running && e.due < next) next = e.due;
  if (next < Infinity) timer = window.setTimeout(tick, Math.max(0, next - performance.now()));
}

function tick() {
  const now = performance.now();
  const phone = !!phoneMq?.matches;
  let handOver = false;
  for (const e of entries) {
    if (!e.running || e.due > now + 8) continue;
    e.played += e.durs[e.step];
    e.step = (e.step + 1) % e.durs.length;
    const d = e.durs[e.step];
    // A late timer (a busy frame) shortens the next step rather than piling up.
    e.due = Math.max(e.due + d, now + d * 0.5);
    e.set(e.step);
    // From 768px the turn passes on at rest, if another card on screen is waiting for one.
    if (!phone && (e.step === 0 || (e.restAnywhere && e.played >= TURN_MS)) && entries.some((x) => !x.turn && onScreen(x))) {
      e.turn = false;
      e.left = d;
      handOver = true;
    }
  }
  if (handOver) sync();
  else arm();
}

function start() {
  if (io) return;
  io = new IntersectionObserver(
    (list) => {
      for (const x of list) {
        const e = entries.find((y) => y.el === x.target);
        if (e) e.ratio = x.isIntersecting ? x.intersectionRatio : 0;
      }
      sync();
    },
    { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] },
  );
  phoneMq = window.matchMedia("(max-width: 767px)");
  phoneMq.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
}

function stop() {
  io?.disconnect();
  io = null;
  phoneMq?.removeEventListener("change", sync);
  phoneMq = null;
  document.removeEventListener("visibilitychange", sync);
  window.clearTimeout(timer);
  last = -1;
}

function register(el: Element, durs: readonly number[], restAnywhere: boolean, set: (step: number) => void) {
  start();
  const e: Entry = { el, durs, restAnywhere, step: 0, due: 0, left: durs[0], ratio: 0, running: false, started: false, turn: false, played: 0, set };
  // Grid order (the cards register in it, but a remount could come later).
  entries.push(e);
  entries.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  io!.observe(el);
  return () => {
    io?.unobserve(el);
    el.removeAttribute("data-mtt-run");
    entries.splice(entries.indexOf(e), 1);
    if (!entries.length) stop();
    else sync();
  };
}

/**
 * Runs a card's loop on the shared clock. Writes `data-mtt-step` on `ref`'s
 * element; with `react`, also returns the step as state (-1 until it starts).
 * The still step a reduced-motion visitor sees is written by the caller.
 */
export function useCardLoop(ref: RefObject<HTMLElement | null>, durs: readonly number[], { off = false, restAnywhere = false, react = false }: { off?: boolean; restAnywhere?: boolean; react?: boolean } = {}) {
  const [step, setStep] = useState(-1);
  const durRef = useRef(durs);
  useEffect(() => {
    const el = ref.current;
    if (!el || off) return;
    return register(el, durRef.current, restAnywhere, (n) => {
      el.setAttribute("data-mtt-step", String(n));
      if (react) setStep(n);
    });
  }, [ref, off, restAnywhere, react]);
  return step;
}

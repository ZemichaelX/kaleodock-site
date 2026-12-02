"use client";

/**
 * Work that can wait for the browser to be idle: a queue that runs one job at
 * a time inside requestIdleCallback, never past the idle deadline, so painting
 * and decoding ahead of time never shows up as a long task while scrolling.
 * Jobs can split themselves: return a function to continue in the next slice.
 */

type Step = () => Step | void;
type Job = { run: Step; priority: number };

const queue: Job[] = [];
let scheduled = false;

type IdleDeadline = { timeRemaining: () => number; didTimeout: boolean };
const ric: (cb: (d: IdleDeadline) => void, opts?: { timeout: number }) => number =
  typeof window !== "undefined" && "requestIdleCallback" in window
    ? (cb, opts) => window.requestIdleCallback(cb, opts)
    : (cb) => window.setTimeout(() => cb({ timeRemaining: () => 8, didTimeout: false }), 16);

/* Idle work waits while the page is actively scrolling: the frames in between
   belong to the scroll. */
let lastScroll = -Infinity;
let listening = false;
function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  const mark = () => {
    lastScroll = performance.now();
  };
  window.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("wheel", mark, { passive: true });
  window.addEventListener("touchmove", mark, { passive: true });
}

function pump(deadline: IdleDeadline) {
  scheduled = false;
  if (performance.now() - lastScroll < 250) {
    window.setTimeout(schedule, 250);
    return;
  }
  // Leave a little of each idle slice for the browser itself.
  while (queue.length && (deadline.timeRemaining() > 4 || deadline.didTimeout)) {
    queue.sort((a, b) => b.priority - a.priority);
    const job = queue[0];
    const next = job.run();
    if (next) job.run = next;
    else queue.shift();
    if (deadline.didTimeout) break;
  }
  if (queue.length) schedule();
}

function schedule() {
  if (scheduled || typeof window === "undefined") return;
  scheduled = true;
  ric(pump, { timeout: 1500 });
}

/** Queue work for idle time. Higher priority runs first. Returns a cancel function. */
export function whenIdle(run: Step, priority = 0): () => void {
  listen();
  const job: Job = { run, priority };
  queue.push(job);
  schedule();
  return () => {
    const i = queue.indexOf(job);
    if (i >= 0) queue.splice(i, 1);
  };
}

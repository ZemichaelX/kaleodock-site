/**
 * When a scripted demo plays: one small state machine, shared by the tour
 * and the showcase. Everything that can start or stop the script is an event
 * here, and the play/pause button is drawn from `status` alone.
 *
 * Status (derived from the facts below, in this order):
 *   off              not ready: the stage isn't mounted yet, or motion is reduced
 *   pausedByUser     the visitor pressed pause; only play (or reduced motion) ends it
 *   userControl      the visitor is using the stage; the 6 s idle timer is running
 *   pausedHidden     the tab is hidden
 *   waiting          less than 40% of the stage is in view, and it hasn't played yet
 *   pausedOffscreen  less than 40% in view, after it has played
 *   playing          the script runs
 *
 * Events and transitions:
 *   ready(on)      off <-> the status the facts give; a pause survives, a hold is dropped
 *   visible        waiting | pausedOffscreen -> playing (other statuses keep theirs)
 *   hidden         playing -> pausedOffscreen
 *   tabHidden      playing | waiting | pausedOffscreen -> pausedHidden
 *   tabVisible     pausedHidden -> playing | waiting | pausedOffscreen
 *   userPause      any (ready) -> pausedByUser
 *   userPlay       pausedByUser | userControl -> playing (or waiting / pausedHidden), from a clean state
 *   userInput      playing | waiting | paused* -> userControl (re-arms the idle timer); ignored while pausedByUser
 *   idleTimeout    userControl -> playing (or waiting / pausedHidden), from a clean state
 *   chapterSelect  userControl -> playing; playing -> playing, restarted on the new chapter;
 *                  pausedByUser and the off-screen statuses keep theirs
 * The script loops (the last chapter leads to the first), so there is no finished state.
 */

export type DemoStatus = "off" | "waiting" | "playing" | "pausedOffscreen" | "pausedHidden" | "pausedByUser" | "userControl";

export type DemoEvent =
  | { type: "ready"; on: boolean }
  | { type: "visible" }
  | { type: "hidden" }
  | { type: "tabVisible" }
  | { type: "tabHidden" }
  | { type: "userPause" }
  | { type: "userPlay" }
  | { type: "userInput" }
  | { type: "idleTimeout" }
  | { type: "chapterSelect" };

export type DemoMachine = {
  status: DemoStatus;
  /** What the visitor wants: play whenever it can, paused, or hands on the stage. */
  intent: "auto" | "paused" | "control";
  /** The stage is mounted and motion isn't reduced. */
  ready: boolean;
  /** At least 40% of the stage is in the viewport. */
  inView: boolean;
  tabVisible: boolean;
  /** It has played since it became ready (tells waiting from pausedOffscreen). */
  started: boolean;
  /** Bumped when the script must start over, even if the status stays `playing`. */
  run: number;
};

export const DEMO_INITIAL: DemoMachine = { status: "off", intent: "auto", ready: false, inView: false, tabVisible: true, started: false, run: 0 };

/** Share of the stage that must be on screen for it to play. */
export const IN_VIEW = 0.4;

function statusOf(m: Omit<DemoMachine, "status">): DemoStatus {
  if (!m.ready) return "off";
  if (m.intent === "paused") return "pausedByUser";
  if (m.intent === "control") return "userControl";
  if (!m.tabVisible) return "pausedHidden";
  if (!m.inView) return m.started ? "pausedOffscreen" : "waiting";
  return "playing";
}

export function demoTransition(m: DemoMachine, e: DemoEvent): DemoMachine {
  let n: DemoMachine;
  switch (e.type) {
    case "ready":
      if (e.on === m.ready) return m;
      n = { ...m, ready: e.on, intent: m.intent === "control" ? "auto" : m.intent, started: e.on ? m.started : false };
      break;
    case "visible":
    case "hidden":
      if (m.inView === (e.type === "visible")) return m;
      n = { ...m, inView: e.type === "visible" };
      break;
    case "tabVisible":
    case "tabHidden":
      if (m.tabVisible === (e.type === "tabVisible")) return m;
      n = { ...m, tabVisible: e.type === "tabVisible" };
      break;
    case "userPause":
      if (!m.ready || m.intent === "paused") return m;
      n = { ...m, intent: "paused" };
      break;
    case "userPlay":
      if (!m.ready || m.intent === "auto") return m;
      n = { ...m, intent: "auto", run: m.run + 1 };
      break;
    case "userInput":
      if (!m.ready || m.intent !== "auto") return m;
      n = { ...m, intent: "control" };
      break;
    case "idleTimeout":
      if (m.intent !== "control") return m;
      n = { ...m, intent: "auto", run: m.run + 1 };
      break;
    case "chapterSelect":
      n = { ...m, intent: m.intent === "control" ? "auto" : m.intent, run: m.run + 1 };
      break;
  }
  const status = statusOf(n);
  return { ...n, status, started: n.started || status === "playing" };
}

/** The play/pause button offers Pause while autoplay is on (playing, or waiting to be seen), Play otherwise. */
export const offersPause = (s: DemoStatus) => s !== "pausedByUser" && s !== "userControl";

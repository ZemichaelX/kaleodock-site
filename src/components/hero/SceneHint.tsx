"use client";

import { Dismiss12Regular } from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useCapture } from "@/lib/capture";
import { engine } from "@/lib/glass/engine";
import { SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import { onSceneSwitch, useMedia, useSceneFlags } from "@/lib/state";

/**
 * The Scenes hint (round 14): a small glass toast above the right end of the
 * dock that teaches the keys. About 3 s after load it asks for Alt + 2 (Game);
 * after the visitor's first switch (a key or a click) it suggests Alt + 5
 * (Night); after the second it says Alt + 0 brings the desktop back and leaves
 * 4 s later. On touch screens and phones it reads "Tap a number to switch
 * Scenes" and leaves 4 s after the first switch.
 *
 * Once per visit (sessionStorage), never in ?capture=1, never over the launch
 * card, the Scene keys or the dock (it stays hidden if it would touch them).
 * Switches made by the phones' Scene loop don't count.
 */

const KEY = "kd-scene-hint";
const DELAY = 3000;
const LINGER = 4000;

function seenThisVisit() {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function markSeen() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // storage blocked: it just may show again on the next load
  }
}

/** A keycap. The Scene's key wears that Scene's accent; Alt stays neutral. */
function Cap({ children, scene }: { children: ReactNode; scene?: SceneId }) {
  const s = scene ? SCENE_BY_ID[scene] : null;
  return (
    <kbd
      className={`sh-cap t-label inline-grid h-[22px] min-w-[22px] place-items-center rounded-[6px] px-1.5 font-sans font-semibold ${s ? "" : "sh-cap-plain"}`}
      style={s ? { background: s.accent, color: s.accentInk } : undefined}
    >
      {children}
    </kbd>
  );
}

const Plus = () => <span className="sh-ink-2">+</span>;

type Step = 0 | 1 | 2 | 3;

export function SceneHint({ place, narrow }: { place: { bottom: number; right?: number } | null; narrow: boolean }) {
  const capture = useCapture();
  const { reduced, demo } = useSceneFlags();
  const touch = useMedia("(hover: none)");
  const tap = touch || narrow || demo;
  // 0: not yet (or never), 1: the first ask, 2: the second, 3: the last word.
  const [step, setStep] = useState<Step>(0);
  const [closed, setClosed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [second, setSecond] = useState<SceneId>("night");
  const [dockRight, setDockRight] = useState<number | null>(null);
  const switches = useRef(0);
  const ref = useRef<HTMLDivElement>(null);

  // Count the visitor's own switches from load, so a quick visitor skips ahead.
  useEffect(() => {
    if (capture || seenThisVisit()) return;
    let shown = false;
    const show = window.setTimeout(() => {
      shown = true;
      const n = switches.current;
      // Two switches before it even showed: they've got it.
      if (n >= 2 && !tap) return markSeen();
      markSeen();
      setStep(tap ? (n >= 1 ? 3 : 1) : n >= 1 ? 2 : 1);
    }, DELAY);
    const off = onSceneSwitch((id, auto) => {
      if (auto) return;
      switches.current += 1;
      if (!shown) return;
      if (tap) {
        setStep(3);
        return;
      }
      if (switches.current === 1) {
        // Already on Night: point at Focus instead.
        setSecond(id === "night" ? "focus" : "night");
        setStep(2);
      } else setStep(3);
    });
    return () => {
      window.clearTimeout(show);
      off();
    };
  }, [capture, tap]);

  // The last word leaves on its own.
  useEffect(() => {
    if (step !== 3) return;
    const t = window.setTimeout(() => setClosed(true), LINGER);
    return () => window.clearTimeout(t);
  }, [step]);

  const visible = !capture && !closed && step > 0 && place !== null;

  // Line its right edge up with the dock's right end (desktop), and stay away
  // from the launch card and the Scene keys. Read once when it shows and on resize.
  useLayoutEffect(() => {
    if (!visible || narrow) return;
    const el = ref.current;
    const host = el?.offsetParent as HTMLElement | null;
    if (!el || !host) return;
    const measure = () => {
      const desk = el.closest(".desktop");
      const dock = desk?.querySelector('[aria-label="Dock"]');
      const h = host.getBoundingClientRect();
      if (dock && place?.right === undefined) {
        const d = dock.getBoundingClientRect();
        setDockRight(Math.max(12, Math.round(h.right - d.right)));
      }
      const r = el.getBoundingClientRect();
      const hit = (sel: string) => {
        const o = desk?.querySelector(sel)?.getBoundingClientRect();
        return !!o && o.width > 0 && r.left < o.right + 16 && r.right > o.left - 16 && r.top < o.bottom + 16 && r.bottom > o.top - 16;
      };
      setBlocked(hit(".hi-card") || hit(".hk-keys") || hit(".kit-desk"));
    };
    measure();
    // The dock changes length with the Scene (its box, not its transform-only morph).
    const dock = el.closest(".desktop")?.querySelector('[aria-label="Dock"]');
    const ro = new ResizeObserver(() => measure());
    if (dock) ro.observe(dock);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [visible, narrow, place?.right, step]);

  // Clear glass on the desktop layer while it shows (CSS glass without WebGL).
  useEffect(() => {
    const el = ref.current;
    if (!visible || !el) return;
    return engine.register(el, "desktop", { tint: 0.24, shadow: 0.2 });
  }, [visible]);

  if (!visible) return null;

  const game = SCENE_BY_ID.game;
  const next = SCENE_BY_ID[second];
  const accent = step === 1 ? game.accent : step === 2 ? next.accent : SCENE_BY_ID.desktop.accent;
  const body = tap ? (
    step === 3 ? (
      <span>That&rsquo;s Scenes.</span>
    ) : (
      <span>Tap a number to switch Scenes</span>
    )
  ) : step === 1 ? (
    <>
      <span>Press</span> <Cap>Alt</Cap> <Plus /> <Cap scene="game">{game.key}</Cap> <span>to switch to {game.name}</span>
    </>
  ) : step === 2 ? (
    <>
      <span>Nice. Try</span> <Cap>Alt</Cap> <Plus /> <Cap scene={second}>{next.key}</Cap> <span>for {next.name}</span>
    </>
  ) : (
    <>
      <span>That&rsquo;s Scenes.</span> <Cap>Alt</Cap> <Plus /> <Cap scene="desktop">0</Cap> <span>brings your desktop back</span>
    </>
  );

  const style: CSSProperties = narrow
    ? { bottom: place!.bottom, right: 16, maxWidth: "calc(100% - 32px)" }
    : { bottom: place!.bottom, right: place!.right ?? dockRight ?? 12, visibility: dockRight === null && place!.right === undefined ? "hidden" : undefined };
  if (blocked) style.visibility = "hidden";

  return (
    <motion.div
      ref={ref}
      role="status"
      aria-live="polite"
      className="scene-hint glass absolute z-[15] flex h-11 items-center gap-2 rounded-[16px] pl-3.5 pr-1.5"
      style={{ ...style, "--sh-accent": accent } as CSSProperties}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
    >
      <span className="sh-dot h-2 w-2 shrink-0 rounded-full" aria-hidden />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${step}-${second}`}
          className="t-text sh-ink flex items-center gap-1.5 whitespace-nowrap font-medium"
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
        >
          {body}
        </motion.span>
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label="Close the Scenes hint"
        className="sh-close grid h-7 w-7 shrink-0 place-items-center rounded-full"
      >
        <Dismiss12Regular aria-hidden />
      </button>
    </motion.div>
  );
}

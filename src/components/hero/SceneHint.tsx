"use client";

import { measureSoon } from "@/lib/heroLegibility";
import { KitClose12 } from "@/components/icons/kitset/KitClose12";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useCapture } from "@/lib/capture";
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
  // KD-365: how far the hint rises to clear the Scene keys (0 when its line fits beside them).
  const [lift, setLift] = useState(0);
  const [second, setSecond] = useState<SceneId>("night");
  const [dockRight, setDockRight] = useState<number | null>(null);
  const switches = useRef(0);
  const ref = useRef<HTMLDivElement>(null);
  const setRef = useCallback((n: HTMLDivElement | null) => {
    ref.current = n;
  }, []);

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
  // Round 15 (hero legibility): the hint takes the ink of the wallpaper behind it once it shows.
  useEffect(() => {
    if (visible) measureSoon();
  }, [visible, step]);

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
      // Where the hint sits in its own row, whatever lift it is drawn with now (data-lift, as rendered).
      const b = el.getBoundingClientRect();
      const drawn = Number(el.dataset.lift ?? 0);
      const at = (up: number) => ({ left: b.left, right: b.right, top: b.top + drawn - up, bottom: b.bottom + drawn - up });
      const hit = (r: ReturnType<typeof at>, sel: string) => {
        const o = desk?.querySelector(sel)?.getBoundingClientRect();
        return !!o && o.width > 0 && r.left < o.right + 16 && r.right > o.left - 16 && r.top < o.bottom + 16 && r.bottom > o.top - 16;
      };
      // KD-365: on upright tablets "That's Scenes. Alt + 0 brings your desktop back" is longer than the
      // room beside the Scene keys and lay over their "Alt + key" (65px at 768x1024). Then it rises one
      // row, 16px above the keys (the room this check keeps), rather than hiding its last line.
      const keys = desk?.querySelector(".hk-keys")?.getBoundingClientRect();
      const up = keys && hit(at(0), ".hk-keys") ? Math.ceil(at(0).bottom - keys.top + 16) : 0;
      setLift(up);
      const r = at(up);
      setBlocked(hit(r, ".hi-card") || hit(r, ".hk-keys") || hit(r, ".kit-desk"));
    };
    measure();
    // The dock changes length with the Scene (its box, not its transform-only morph).
    const dock = el.closest(".desktop")?.querySelector('[aria-label="Dock"]');
    const ro = new ResizeObserver(() => measure());
    if (dock) ro.observe(dock);
    // KD-365: and the hint itself. A new line comes in after the old one has gone, so the glass grows
    // after the first read, and nothing read it again.
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [visible, narrow, place?.right, step]);

  // Round 43: the hint is CSS glass only (gc-surface: the guard fill and the backdrop blur), not a
  // WebGL pane. As a WebGL pane its CSS fill went transparent once drawn, and on a frame where the
  // pane wasn't drawn (CI, 1920 dark launched, the first Scene switch) "Press" sat on the bare
  // wallpaper's gold petal at 2.83:1. A floating surface (data-floating), so it takes the guard
  // (tone.css), as the dock's toast does.

  let node: ReactNode = null;
  if (visible && place) {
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
      ? { bottom: place.bottom, right: 16, maxWidth: "calc(100% - 32px)" }
      : { bottom: place.bottom + lift, right: place.right ?? dockRight ?? 12, visibility: dockRight === null && place.right === undefined ? "hidden" : undefined };
    if (blocked) style.visibility = "hidden";

    node = (
      <motion.div
        key="scene-hint"
        ref={setRef}
        role="status"
        aria-live="polite"
        data-floating
        data-lift={lift || undefined}
        className="scene-hint gc-surface absolute z-[15] flex h-11 items-center gap-2 rounded-[16px] pl-3.5 pr-1.5"
        style={{ ...style, "--sh-accent": accent } as CSSProperties}
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
        animate={reduced ? IN_REDUCED : IN}
        exit={reduced ? OUT_REDUCED : OUT}
      >
        <span className="sh-dot h-2 w-2 shrink-0 rounded-full" aria-hidden />
        {/* A text change crossfades: the old line fades out in place while the new one fades in and rises 4px.
            Round 44: both lines share one grid cell, so the glass stays as wide as the wider line until the old
            one has gone, both lines end-aligned (the hint is anchored by its right edge, so the new line is where it
            stays). Popped out of the layout (popLayout), the old line kept its place while the
            right-anchored hint shrank to the new one: "Press" hung past the glass's left edge onto the bare
            wallpaper for a frame (CI: 2.83:1 at the first switch, 1440 dark launched). */}
        <span className="grid items-center justify-items-end">
          {/* KD tester: the two lines crossfaded on top of each other, unreadable for 180ms. Now the old
              line fades out (120ms) and only then the new one comes in; the glass keeps the old line's
              width until it has gone, so nothing hangs past its edge. */}
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              key={`${step}-${second}`}
              style={{ gridArea: "1 / 1" }}
              className="t-text sh-ink flex items-center gap-1.5 whitespace-nowrap font-medium"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={reduced ? TEXT_IN_REDUCED : TEXT_IN}
              exit={reduced ? TEXT_OUT_REDUCED : TEXT_OUT}
            >
              {body}
            </motion.span>
          </AnimatePresence>
        </span>
        <button
          type="button"
          onClick={() => setClosed(true)}
          aria-label="Close the Scenes hint"
          className="sh-close grid h-7 w-7 shrink-0 place-items-center rounded-full"
        >
          <KitClose12 aria-hidden />
        </button>
      </motion.div>
    );
  }

  return <AnimatePresence>{node}</AnimatePresence>;
}

/*
 * Round 15 motion (Figma 392:21289). Toast in: a 420/34 spring (about 280ms),
 * opacity 0 to 1 and 14px up. A text change inside: a crossfade, the new line
 * rising 4px, 180ms. Toast out: 180ms cubic-bezier(0.4, 0, 1, 1), opacity to 0
 * and 8px down. Reduced motion: opacity only, 150ms in and 120ms out (and a
 * plain 150ms crossfade for a text change).
 */
const IN = { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 420, damping: 34 } };
const OUT = { opacity: 0, y: 8, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] as const } };
const IN_REDUCED = { opacity: 1, transition: { duration: 0.15, ease: "linear" as const } };
const OUT_REDUCED = { opacity: 0, transition: { duration: 0.12, ease: "linear" as const } };
const TEXT_IN = { opacity: 1, y: 0, transition: { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] as const } };
const TEXT_OUT = { opacity: 0, transition: { duration: 0.12, ease: "linear" as const } };
const TEXT_IN_REDUCED = { opacity: 1, transition: { duration: 0.15, ease: "linear" as const } };
const TEXT_OUT_REDUCED = { opacity: 0, transition: { duration: 0.12, ease: "linear" as const } };

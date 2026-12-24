"use client";

import { ISLAND_H as HERO_ISLAND_H } from "@/lib/heroMetrics";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useTransform, type AnimationPlaybackControls } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Round 15: the Island's glass and its morph (Figma motion spec 392:21289,
 * Island 392:21586). One shell for every Island on the site: the hero's, the
 * Try it desk's and the Moods desk's.
 *
 * The glass is three layers, a 3-slice: a left cap and a right cap (22px wide,
 * the full radius) and a flat middle strip. When the moment changes width the
 * caps translate on X by half the change each and only the middle strip scales
 * on X, so the round ends never stretch. Content never scales. Spring:
 * stiffness 420, damping 34 (about 420ms). The old moment fades out in 120ms;
 * the new one fades in and rises 6px, 260ms after a 60ms delay. Only transform
 * and opacity animate.
 *
 * Reduced motion (the OS setting or the site's own flag): a crossfade only.
 * Each moment brings its own still pill of glass and the two crossfade, 150ms;
 * nothing scales.
 *
 * Layers (globals.css, Round 15 block):
 *   .isl-pill   the whole pill, still: fill, rim and drop shadow. Shown at rest (and before the
 *               first measure, and per moment when reduced), so a still Island has no seams
 *   .isl-slice  each 3-slice layer (.isl-cap-l, .isl-mid, .isl-cap-r): fill and rim, only while it morphs
 *   .isl-shadow the drop shadow under the 3-slice while it morphs (one pill-shaped layer, scaled on X)
 *   .isl-pane   an invisible pane for the WebGL refraction (hero only), see `pane`
 * The shell root carries `isl` plus the skin class (`isl-site`, `isl-kit`, `isl-md`).
 */

export const ISLAND_H = HERO_ISLAND_H;
export const ISLAND_R = 22;
const CAP = ISLAND_R;
export const ISLAND_SPRING = { type: "spring" as const, stiffness: 420, damping: 34 };
export const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

type Skin = "site" | "kit" | "md";

type Props = {
  /** Which moment is showing; a new key crossfades the content and morphs the glass. */
  momentKey: string;
  children: ReactNode;
  reduced: boolean;
  skin?: Skin;
  /** Timer done: 6px padding all round (its Dismiss button is 6px in). */
  tight?: boolean;
  /** The widest a moment may be (its text truncates past it). */
  maxWidth?: number;
  className?: string;
  style?: CSSProperties;
  /** Render the root as a button (the hero's Island scrolls to the top). Leave it a div when a moment has its own button. */
  onClick?: () => void;
  ariaLabel?: string;
  /** Live region for moments that change on their own (Try it). */
  live?: boolean;
  demo?: string;
  /** Register the WebGL refraction pane (the hero's desktop layer); returns its cleanup. */
  pane?: (el: HTMLElement) => () => void;
  /** Called on every frame of a morph (to keep the WebGL glass drawing). */
  onMorph?: () => void;
};

export function IslandShell({ momentKey, children, reduced, skin = "site", tight = false, maxWidth, className = "", style, onClick, ariaLabel, live, demo, pane, onMorph }: Props) {
  // W: the width the glass is heading to (layout, set once per change); w: the sprung width it shows now.
  const W = useMotionValue(0);
  const w = useMotionValue(0);
  const [measured, setMeasured] = useState(false);
  const measuredRef = useRef(false);
  const reducedRef = useRef(reduced);
  const morphRef = useRef(onMorph);
  useLayoutEffect(() => {
    reducedRef.current = reduced;
    morphRef.current = onMorph;
  });
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const mountedAt = useRef(0);
  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);

  // Only the moment that is present reports (a leaving one keeps quiet while it fades).
  const onWidth = useCallback(
    (width: number) => {
      if (width < 2) return;
      if (!measuredRef.current) {
        measuredRef.current = true;
        W.jump(width);
        w.jump(width);
        setMeasured(true);
        return;
      }
      if (Math.abs(W.get() - width) < 0.5) return;
      W.set(width);
      anim.current?.stop();
      // Corrections while the page settles (web fonts arriving) snap instead of morphing.
      const settling = performance.now() - mountedAt.current < 1200 || (typeof document !== "undefined" && document.fonts?.status === "loading");
      if (reducedRef.current || settling) w.jump(width);
      else anim.current = animate(w, width, ISLAND_SPRING);
    },
    [W, w],
  );

  useEffect(() => () => anim.current?.stop(), []);
  useEffect(() => {
    const a = w.on("change", () => morphRef.current?.());
    const b = W.on("change", () => morphRef.current?.());
    return () => {
      a();
      b();
    };
  }, [w, W]);

  // The 3-slice, all from the two widths, so the layers move together in one frame.
  const half = useTransform(() => -W.get() / 2);
  const capLX = useTransform(() => -(w.get() - W.get()) / 2);
  const capRLeft = useTransform(() => W.get() / 2 - CAP);
  const capRX = useTransform(() => (w.get() - W.get()) / 2);
  const midLeft = useTransform(() => -(W.get() / 2 - CAP));
  const midW = useTransform(() => Math.max(1, W.get() - 2 * CAP));
  const midS = useTransform(() => Math.max(0, w.get() - 2 * CAP) / Math.max(1, W.get() - 2 * CAP));
  const s = useTransform(() => (W.get() > 0 ? w.get() / W.get() : 1));
  // The whole pill shows at rest, the slices only while the widths differ (a toggle, not an animation).
  const atRest = useTransform(() => (Math.abs(w.get() - W.get()) < 0.5 ? "visible" : "hidden"));
  const inMotion = useTransform(() => (Math.abs(w.get() - W.get()) < 0.5 ? "hidden" : "visible"));
  // The pane's radius is read as style radius x its visual scale: undo the scale so it stays 22.
  const paneR = useTransform(() => `${(ISLAND_R / Math.max(0.05, W.get() > 0 ? w.get() / W.get() : 1)).toFixed(3)}px`);

  const paneEl = useRef<HTMLSpanElement>(null);
  const showPane = !!pane && measured;
  useEffect(() => {
    const el = paneEl.current;
    if (!showPane || !el || !pane) return;
    return pane(el);
  }, [showPane, pane]);

  const morph = measured && !reduced;
  const cells = (
    <AnimatePresence initial={false}>
      <Cell key={momentKey} id={momentKey} reduced={reduced} tight={tight} maxWidth={maxWidth} onWidth={onWidth} still={reduced}>
        {children}
      </Cell>
    </AnimatePresence>
  );

  const Root = onClick ? "button" : "div";
  return (
    <Root
      {...(onClick ? { type: "button" as const, onClick } : {})}
      role={live ? "status" : undefined}
      aria-live={live ? "polite" : undefined}
      data-demo={demo}
      className={`isl isl-${skin} relative inline-grid h-11 items-center justify-items-center text-[13px] ${className}`}
      style={style}
    >
      <span className="pointer-events-none absolute inset-0" aria-hidden>
        {/* Before the first measure (server HTML, hydration) the glass is one still pill the size of the moment. */}
        {!measured && !reduced && <span className="isl-pill absolute inset-0" />}
        {measured && (
          <span className="absolute left-1/2 top-0 h-full w-0">
            {morph && (
              <>
                {/* At rest: one whole pill (no seams in its blur or rim). */}
                <motion.span className="isl-pill absolute top-0 h-full" style={{ left: half, width: W, visibility: atRest }} />
                {/* While it morphs: the 3-slice and its shadow. */}
                <motion.span className="isl-shadow absolute top-0 h-full" style={{ left: half, width: W, scaleX: s, visibility: inMotion }} />
                <motion.span className="isl-slice isl-cap-l absolute top-0 h-full" style={{ left: half, width: CAP, x: capLX, visibility: inMotion }} />
                <motion.span className="isl-slice isl-mid absolute top-0 h-full" style={{ left: midLeft, width: midW, scaleX: midS, visibility: inMotion }} />
                <motion.span className="isl-slice isl-cap-r absolute top-0 h-full" style={{ left: capRLeft, width: CAP, x: capRX, visibility: inMotion }} />
              </>
            )}
            {pane && <motion.span ref={paneEl} className="isl-pane absolute top-0 h-full" style={{ left: half, width: W, scaleX: s, borderRadius: paneR }} />}
          </span>
        )}
      </span>
      {/* The name is a hidden line, not an aria-label: an aria-label would hide the moment's own
          words (WCAG 2.5.3), and as a status it is what gets read when the moment changes. */}
      {ariaLabel ? (
        <>
          <span className="sr-only">{ariaLabel}</span>
          <span aria-hidden className="contents">
            {cells}
          </span>
        </>
      ) : (
        cells
      )}
    </Root>
  );
}

const ENTER = { opacity: 1, y: 0, transition: { duration: 0.26, delay: 0.06, ease: EASE_OUT } };
const EXIT = { opacity: 0, transition: { duration: 0.12, ease: "linear" as const } };
const FADE_IN = { opacity: 1, transition: { duration: 0.15, ease: "linear" as const } };
const FADE_OUT = { opacity: 0, transition: { duration: 0.15, ease: "linear" as const } };

/** One moment at its natural width, centred on the Island (the old and the new share the grid cell while they cross). */
function Cell({
  reduced,
  tight,
  maxWidth,
  onWidth,
  still,
  children,
}: {
  id: string;
  reduced: boolean;
  tight: boolean;
  maxWidth?: number;
  onWidth: (w: number) => void;
  still: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const present = useIsPresent();
  const report = useRef(onWidth);
  const presentRef = useRef(present);
  useLayoutEffect(() => {
    report.current = onWidth;
    presentRef.current = present;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Round 17c: the width comes from the ResizeObserver's own first report (it runs
    // after layout, before paint), not from offsetWidth in this layout effect: a cell
    // mounting in the Scene switch's commit forced a full-page layout there.
    const ro = new ResizeObserver(([e]) => {
      if (!presentRef.current) return;
      const w = e.borderBoxSize?.[0]?.inlineSize ?? e.target.getBoundingClientRect().width;
      report.current(Math.ceil(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.span
      ref={ref}
      className={`isl-cell relative col-start-1 row-start-1 flex h-11 min-w-0 items-center whitespace-nowrap ${tight ? "px-1.5" : "pl-1.5 pr-4"}`}
      style={{ maxWidth }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
      animate={reduced ? FADE_IN : ENTER}
      exit={reduced ? FADE_OUT : EXIT}
    >
      {/* Reduced motion: each moment wears its own still pill, and the two crossfade. */}
      {still && <span className="isl-pill pointer-events-none absolute inset-0" aria-hidden />}
      <span className="relative flex min-w-0 items-center">{children}</span>
    </motion.span>
  );
}

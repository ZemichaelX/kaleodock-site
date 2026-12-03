"use client";

import { motion, motionValue, useTransform, type MotionValue, type Transition } from "framer-motion";
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SCENES, type SceneId } from "@/lib/scenes";
import { useSceneFlags, useActiveSceneId } from "@/lib/state";
import { KAI_BOX, KAI_FOOT, Kai, type KaiMood } from "./Kai";

const MOODS = new Set<SceneId>(SCENES.map((s) => s.id));

/** Kai's mood for a scene. "Your desktop" isn't a mood; it reads as Focus. */
export function moodOf(id: SceneId): KaiMood {
  return MOODS.has(id) ? (id as KaiMood) : "focus";
}

const DONE = motionValue(1);
const SIZE = 56;
const H = (SIZE * KAI_BOX.h) / KAI_BOX.w;
/** Room above the cards for Kai to stand in. */
export const KAI_ROOM = 52;
/** How far the chosen card rises (px). Kai rises with the card he stands on. */
export const CAP_LIFT = 6;
/** Kai's ledge beside the section heading, where he rests while no Scene is on. */
const LEDGE_W = 88;
const LEDGE_GAP = 20;
/** How high he jumps between the ledge and a card (px above the higher end). */
const HOP = 44;

/** Where Kai stands; `hop` when he got there from the ledge or left it, `first` on the first placement. */
/** How far Kai reaches above the surface he stands on. */
const KAI_TALL = H * (1 - KAI_FOOT);

/**
 * Where the ledge goes, relative to `box`: just after the last word of a
 * heading line, on its baseline. The last line that has room for it wins,
 * as long as Kai standing there clears the lines above; on a phone that is
 * often the first line, with Kai's head in the section's top padding.
 */
function findLedge(heading: HTMLElement, box: HTMLElement): Ledge {
  const b = box.getBoundingClientRect();
  const w = box.offsetWidth;
  const range = document.createRange();
  range.selectNodeContents(heading);
  // One box per line (a line can come back as several rects).
  const lines: { left: number; right: number; top: number; bottom: number }[] = [];
  for (const r of range.getClientRects()) {
    if (!r.width) continue;
    const line = lines.find((x) => Math.abs(x.top - r.top) < 4);
    if (line) {
      line.left = Math.min(line.left, r.left - b.left);
      line.right = Math.max(line.right, r.right - b.left);
    } else lines.push({ left: r.left - b.left, right: r.right - b.left, top: r.top - b.top, bottom: r.bottom - b.top });
  }
  if (!lines.length) return { x: w - LEDGE_W, y: -40 };
  const fs = parseFloat(getComputedStyle(heading).fontSize) || 40;
  // The text box's bottom sits about 0.2em under the baseline.
  const baseline = (i: number) => Math.round(lines[i].bottom - fs * 0.2);
  for (let i = lines.length - 1; i >= 0; i--) {
    const x = lines[i].right + LEDGE_GAP;
    if (x + LEDGE_W > w) continue;
    const head = baseline(i) - KAI_TALL;
    const kx0 = x + LEDGE_W / 2 - SIZE / 2;
    const clear = lines.slice(0, i).every((u) => u.bottom <= head || u.right <= kx0 - 4);
    if (clear) return { x: Math.round(x), y: baseline(i) };
  }
  // No room beside any line: the right end of the first line.
  return { x: w - LEDGE_W, y: baseline(0) };
}

type Spot ={ x: number; y: number; cell: number; home: boolean; hop: boolean; first: boolean; fromY: number };
type Ledge = { x: number; y: number };

/**
 * The scene cards, with Kai standing on the top edge of the chosen one. His
 * mood follows the Scene. With no Scene on ("Your desktop", Alt + 0) no card
 * is chosen, so he rests on a small ledge beside the section heading and hops
 * to a card when one is picked, and back again. Where the cards wrap onto more
 * than one row there is no room above the lower rows, so he stays on his
 * ledge and only his mood changes.
 */
export function ScenesWithKai({ className = "", gridClass, progress, children }: { className?: string; gridClass: string; progress?: MotionValue<number>; children: ReactNode }) {
  // The picked Scene, updated in the click itself: Kai hops in the same frame.
  const { reduced } = useSceneFlags();
  const sceneId = useActiveSceneId();
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const activeIndex = SCENES.findIndex((s) => s.id === sceneId);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [ledge, setLedge] = useState<Ledge | null>(null);

  // Layout reads only on mount, on resize and when the fonts load: never on scroll
  // and never on a Scene change. The cards' and the ledge's positions are cached;
  // picking a Scene only looks its card up, so the click's frame reads no layout.
  const geo = useRef<{ row: boolean; cells: { left: number; width: number }[]; ledge: Ledge } | null>(null);
  const activeRef = useRef(activeIndex);
  const placeFromGeo = useCallback(() => {
    const g = geo.current;
    if (!g) return;
    const l = g.ledge;
    setLedge((p) => (p && p.x === l.x && p.y === l.y ? p : l));
    const ai = activeRef.current;
    const home = ai < 0 || !g.row || !g.cells[ai];
    const x = home ? Math.round(l.x + LEDGE_W / 2 - SIZE / 2) : g.cells[ai].left + g.cells[ai].width / 2 - SIZE / 2;
    const y = home ? l.y - KAI_ROOM : -CAP_LIFT;
    setSpot((p) => {
      if (p && p.x === x && p.y === y && p.home === home) return p;
      // A resize moves him without a hop; only leaving or reaching the ledge does.
      return { x, y, cell: home ? -1 : ai, home, hop: !!p && p.home !== home, first: !p, fromY: p?.y ?? y };
    });
  }, []);

  useLayoutEffect(() => {
    const el = grid.current;
    const box = root.current;
    if (!el || !box) return;
    const heading = box.closest("section")?.querySelector("h2") ?? null;
    let live = true;
    const measure = () => {
      if (!live) return;
      const cells = [...el.children] as HTMLElement[];
      const row = cells.length > 1 && cells[0].offsetTop === cells[1].offsetTop && cells[0].offsetTop === cells[cells.length - 1].offsetTop;
      const ledge = heading ? findLedge(heading, box) : { x: box.offsetWidth - LEDGE_W, y: -40 };
      geo.current = { row, cells: cells.map((c) => ({ left: c.offsetLeft, width: c.offsetWidth })), ledge };
      placeFromGeo();
    };
    measure();
    // Funnel Display changes the heading's width when it loads.
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (heading) ro.observe(heading);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [placeFromGeo]);

  useLayoutEffect(() => {
    activeRef.current = activeIndex;
    placeFromGeo();
  }, [activeIndex, placeFromGeo]);

  // How he gets there: a hop between the ledge and a card, a slide between
  // cards. Reduced motion: he simply appears in place.
  let animate: { x: number; y: number | (number | null)[] } | undefined;
  let transition: Transition = { duration: 0 };
  if (spot) {
    animate = { x: spot.x, y: spot.y };
    if (spot.hop && !reduced) {
      animate = { x: spot.x, y: [null, Math.min(spot.fromY, spot.y) - HOP, spot.y] };
      transition = { x: { duration: 0.55, ease: [0.3, 0, 0.3, 1] }, y: { duration: 0.55, times: [0, 0.42, 1], ease: ["easeOut", "easeIn"] } };
    } else if (!spot.first && !reduced) {
      transition = { type: "spring", stiffness: 260, damping: 26 };
    }
  }

  // In the scroll stage Kai arrives once the cards have landed.
  const opacity = useTransform(progress ?? DONE, [0.72, 0.84], [0, 1]);
  const home = spot?.home ?? true;

  return (
    <div ref={root} className={`relative ${className}`} style={{ paddingTop: KAI_ROOM }}>
      {ledge && (
        <motion.span className="pointer-events-none absolute left-0 top-0" style={{ x: ledge.x, y: ledge.y - 1, opacity: progress ? opacity : 1 }} aria-hidden>
          <span className={`kai-ledge block ${home ? "is-home" : ""}`} style={{ width: LEDGE_W }} />
        </motion.span>
      )}
      {spot && animate && (
        <motion.div
          className="pointer-events-none absolute left-0 z-10"
          style={{ top: KAI_ROOM - H + H * KAI_FOOT, opacity: progress ? opacity : 1 }}
          initial={false}
          animate={animate}
          transition={transition}
        >
          <Kai mood={moodOf(sceneId)} size={SIZE} />
        </motion.div>
      )}
      <div ref={grid} className={gridClass}>
        {children}
      </div>
    </div>
  );
}

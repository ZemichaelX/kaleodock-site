"use client";

import { motion, motionValue, useTransform, type MotionValue } from "framer-motion";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SCENES, type SceneId } from "@/lib/scenes";
import { useScene } from "@/lib/state";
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

/**
 * The scene cards, with Kai standing on the top edge of the chosen one. His
 * mood follows the Scene. On layouts where the cards stack, he stands on the
 * top edge of the list, at the right.
 */
export function ScenesWithKai({ className = "", gridClass, progress, children }: { className?: string; gridClass: string; progress?: MotionValue<number>; children: ReactNode }) {
  const { scene, reduced } = useScene();
  const grid = useRef<HTMLDivElement>(null);
  // Remember the last of the five moods, so "Your desktop" keeps Kai where he was.
  const [last, setLast] = useState<SceneId>("focus");
  if (MOODS.has(scene.id) && scene.id !== last) setLast(scene.id);
  const index = SCENES.findIndex((s) => s.id === last);
  const activeIndex = SCENES.findIndex((s) => s.id === scene.id);
  // Where Kai stands: x, and which card is under his feet (it may be lifted).
  const [spot, setSpot] = useState<{ x: number; cell: number } | null>(null);

  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const put = (x: number, cell: number) => setSpot((p) => (p && p.x === x && p.cell === cell ? p : { x, cell }));
    const place = () => {
      const cells = [...el.children] as HTMLElement[];
      const row = cells.length > 1 && cells[0].offsetTop === cells[1].offsetTop && cells[0].offsetTop === cells[cells.length - 1].offsetTop;
      if (row && cells[index]) {
        put(cells[index].offsetLeft + cells[index].offsetWidth / 2 - SIZE / 2, index);
        return;
      }
      // Stacked: he stands at the right of the top row, on whichever card is there.
      const x = el.offsetWidth - SIZE - 20;
      const mid = x + SIZE / 2;
      const top = cells[0]?.offsetTop ?? 0;
      const cell = cells.findIndex((c) => c.offsetTop === top && c.offsetLeft <= mid && c.offsetLeft + c.offsetWidth >= mid);
      put(x, cell);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [index]);
  const x = spot?.x ?? null;
  const rise = spot && spot.cell >= 0 && spot.cell === activeIndex ? -CAP_LIFT : 0;

  // In the scroll stage Kai arrives once the cards have landed.
  const opacity = useTransform(progress ?? DONE, [0.72, 0.84], [0, 1]);

  return (
    <div className={`relative ${className}`} style={{ paddingTop: KAI_ROOM }}>
      {x !== null && (
        <motion.div
          className="pointer-events-none absolute left-0 z-10"
          style={{ top: KAI_ROOM - H + H * KAI_FOOT, opacity: progress ? opacity : 1 }}
          initial={false}
          animate={{ x, y: rise }}
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}
        >
          <Kai mood={moodOf(last)} size={SIZE} />
        </motion.div>
      )}
      <div ref={grid} className={gridClass}>
        {children}
      </div>
    </div>
  );
}

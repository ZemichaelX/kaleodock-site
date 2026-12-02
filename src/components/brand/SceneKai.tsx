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

/**
 * The scene cards, with Kai standing on the top edge of the chosen one. His
 * mood follows the Scene. On layouts where the cards stack, he stands on the
 * top edge of the list, at the right.
 */
export function ScenesWithKai({ className = "", gridClass, progress, children }: { className?: string; gridClass: string; progress?: MotionValue<number>; children: ReactNode }) {
  const { scene } = useScene();
  const grid = useRef<HTMLDivElement>(null);
  // Remember the last of the five moods, so "Your desktop" keeps Kai where he was.
  const [last, setLast] = useState<SceneId>("focus");
  if (MOODS.has(scene.id) && scene.id !== last) setLast(scene.id);
  const index = SCENES.findIndex((s) => s.id === last);
  const [x, setX] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const place = () => {
      const cells = [...el.children] as HTMLElement[];
      const row = cells.length > 1 && cells[0].offsetTop === cells[1].offsetTop && cells[0].offsetTop === cells[cells.length - 1].offsetTop;
      if (row && cells[index]) setX(cells[index].offsetLeft + cells[index].offsetWidth / 2 - SIZE / 2);
      else setX(el.offsetWidth - SIZE - 20);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [index]);

  // In the scroll stage Kai arrives once the cards have landed.
  const opacity = useTransform(progress ?? DONE, [0.72, 0.84], [0, 1]);

  return (
    <div className={`relative ${className}`} style={{ paddingTop: KAI_ROOM }}>
      {x !== null && (
        <motion.div
          className="pointer-events-none absolute left-0 z-10"
          style={{ top: KAI_ROOM - H + H * KAI_FOOT, opacity: progress ? opacity : 1 }}
          initial={false}
          animate={{ x }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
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

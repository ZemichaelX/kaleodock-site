"use client";

import { motion } from "framer-motion";
import { IslandPill, MomentApp, MomentCharging, MomentMusic, MomentTimer } from "@/components/sections/teaser/island";
import { useSceneFlags } from "@/lib/state";

/**
 * Round 14 (Figma 124:407): four of the Island's moments stacked on the card's
 * wallpaper, 64px apart, centred: an app launched (Discord), the song, the
 * focus timer and charging. The same pills the desk's Island morphs between,
 * in round 15's one type scale (Figma 392:21586).
 */
const PILLS = [
  { key: "app", node: <MomentApp app="discord" /> },
  { key: "music", node: <MomentMusic /> },
  { key: "timer", node: <MomentTimer /> },
  { key: "charge", node: <MomentCharging /> },
];

export function IslandStack() {
  const { reduced } = useSceneFlags();
  return (
    // The stack comes in together (one observer on the list), each pill a beat after the one above.
    <motion.ul
      className="flex flex-col items-center gap-3 md:gap-5"
      aria-label="The Island's moments"
      initial={reduced ? false : "out"}
      whileInView="in"
      viewport={{ once: true, amount: 0.3 }}
    >
      {PILLS.map((p, i) => (
        <motion.li
          key={p.key}
          variants={{ out: { opacity: 0, y: 10 }, in: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.45, delay: reduced ? 0 : 0.08 * i, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <IslandPill>{p.node}</IslandPill>
        </motion.li>
      ))}
    </motion.ul>
  );
}

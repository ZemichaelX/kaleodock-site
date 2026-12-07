"use client";

import { motion } from "framer-motion";
import { ChargeGlyph, IslandPill, MomentApp, MomentMusic, MomentValue, TimerGlyph } from "@/components/sections/teaser/island";
import { useSceneFlags } from "@/lib/state";

/**
 * Round 14 (Figma 124:407): four of the Island's moments stacked on the card's
 * wallpaper, 64px apart, centred: an app launched (Discord), the song, the
 * focus timer and charging. The same pills the desk's Island morphs between.
 */
const PILLS = [
  { key: "app", tight: true, node: <MomentApp app="discord" /> },
  { key: "music", tight: false, node: <MomentMusic /> },
  { key: "timer", tight: false, node: <MomentValue lead={<TimerGlyph />} value="18:24" label="Focus, round 2 of 4" /> },
  { key: "charge", tight: false, node: <MomentValue lead={<ChargeGlyph />} value="82%" label="Full at 23:10" /> },
];

export function IslandStack() {
  const { reduced } = useSceneFlags();
  return (
    <ul className="flex flex-col items-center gap-3 md:gap-5" aria-label="The Island's moments">
      {PILLS.map((p, i) => (
        <motion.li
          key={p.key}
          initial={reduced ? false : { opacity: 0, y: 10, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.45, delay: reduced ? 0 : 0.08 * i, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <IslandPill tight={p.tight}>{p.node}</IslandPill>
        </motion.li>
      ))}
    </ul>
  );
}

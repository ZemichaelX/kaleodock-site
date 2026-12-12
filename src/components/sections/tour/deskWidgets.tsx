"use client";

import { AnimatePresence, motion } from "framer-motion";
import { KCard } from "@/components/sections/teaser/kit";
import { FrameFace } from "@/components/widgets/frame/FrameFace";
import { ClockWidget, WeatherWidget } from "@/components/sections/teaser/widgets";
import type { SceneId } from "@/lib/scenes";

/**
 * Round 14: the widgets on the tour's desk. Figma's Try it desk shows
 * Calendar - Today (63:1596): M on the desktop (the evening, the call happening
 * now marked), S on a phone (the event now). Scenes that live in the evening
 * keep it; Game, Stream, Chill and Create put the clock and the weather there
 * instead, so a Scene switch changes the desk's widgets too.
 */

/**
 * Calendar - Today, the catalogue face (round 25: the Figma component at its size, on the
 * shared WidgetFrame; this desk drew its own copy before, the day at Display/XL 48 and
 * padding 12 on S). M on the desktop, S on a phone.
 */
function Calendar({ size }: { size: "S" | "M" }) {
  return (
    <KCard size={size} label="Calendar, today" style={{ padding: 0 }}>
      <FrameFace name="Calendar - Today" size={size} live />
    </KCard>
  );
}

const EVENING: SceneId[] = ["desktop", "code", "night", "focus"];

/** The desk's widget for a Scene, top left; it swaps with a short fade when the Scene changes. */
export function TourDeskWidget({ scene, phone, reduced }: { scene: SceneId; phone: boolean; reduced: boolean }) {
  const cal = EVENING.includes(scene);
  return (
    <div className="pointer-events-none absolute" style={phone ? { left: 16, top: 76 } : { left: 40, top: 96 }}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={cal ? "cal" : "clock"}
          inert
          className="flex gap-4"
          initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.15, ease: [0.2, 0.8, 0.2, 1] } }}
          exit={{ opacity: 0, y: -6, transition: { duration: reduced ? 0 : 0.2 } }}
        >
          {cal ? (
            <Calendar size={phone ? "S" : "M"} />
          ) : (
            <>
              <ClockWidget />
              {!phone && <WeatherWidget />}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

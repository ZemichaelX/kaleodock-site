"use client";

import { AnimatePresence, motion } from "framer-motion";
import { KCard, KChip } from "@/components/sections/teaser/kit";
import { ClockWidget, WeatherWidget } from "@/components/sections/teaser/widgets";
import type { SceneId } from "@/lib/scenes";

/**
 * Round 14: the widgets on the tour's desk. Figma's Try it desk shows
 * Calendar - Today (63:1596): M on the desktop (the evening, the call happening
 * now marked), S on a phone (the event now). Scenes that live in the evening
 * keep it; Game, Stream, Chill and Create put the clock and the weather there
 * instead, so a Scene switch changes the desk's widgets too.
 */

const EVENTS = [
  { title: "Gym", when: "19:00 to 20:00", past: true },
  { title: "Call with Alex Morgan", when: "21:00 to 22:00", now: true },
  { title: "Write release notes", when: "22:15 to 23:00" },
];

function CalendarM() {
  return (
    <KCard size="M" label="Calendar, today" className="!flex-row gap-4">
      <div className="flex h-full w-16 shrink-0 flex-col justify-between">
        <div className="flex flex-col">
          <span className="t-label text-[var(--accent-text)]">SAT</span>
          <span className="t-d-xl t-trim !font-medium text-[var(--ink)]">5</span>
        </div>
        <span className="t-label text-[var(--ink-2)]">December</span>
      </div>
      <span className="h-full w-px shrink-0 bg-[var(--kt-line)]" aria-hidden />
      <ul className="flex h-full min-w-0 flex-1 flex-col justify-between">
        {EVENTS.map((e) => (
          <li key={e.title} className="flex items-stretch gap-2">
            <span className="w-[3px] shrink-0 rounded-full" style={{ background: e.past ? "var(--kt-track)" : "var(--accent)" }} aria-hidden />
            <span className={`flex min-w-0 flex-col gap-0.5 ${e.past ? "text-[var(--ink-2)]" : "text-[var(--ink)]"}`}>
              <span className="t-title truncate">{e.title}</span>
              <span className="t-label text-[var(--ink-2)]">{e.when}</span>
            </span>
            {e.now && (
              <span className="ml-auto self-start">
                <KChip tone="accent">Now</KChip>
              </span>
            )}
          </li>
        ))}
      </ul>
    </KCard>
  );
}

function CalendarS() {
  return (
    <KCard size="S" label="Calendar, today" className="justify-between">
      <div className="flex flex-col">
        <span className="t-label text-[var(--accent-text)]">Saturday</span>
        <span className="t-d-xl t-trim mt-1 !font-medium text-[var(--ink)]">5</span>
      </div>
      <div className="flex items-stretch gap-2">
        <span className="w-[3px] shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="t-title text-[var(--ink)]">Call with Alex Morgan</span>
          <span className="t-label text-[var(--ink-2)]">Now, until 22:00</span>
        </span>
      </div>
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
            phone ? <CalendarS /> : <CalendarM />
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

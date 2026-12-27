"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { darkMark, toneVars } from "@/components/sections/teaser/tone";
import { SCENE_BY_ID, SCENES } from "@/lib/scenes";
import { useScene, useSceneFlags } from "@/lib/state";
import {
  CC_LOOP,
  ControlArt,
  ISLAND_LOOP,
  IslandArt,
  LAKE,
  NOTE_LOOP,
  NotificationArt,
  PREVIEWS_LOOP,
  PreviewsArt,
  SCENES_LOOP,
  SCREENS_LOOP,
  ScenesArt,
  ScenesBack,
  ScreensArt,
  SEARCH_LOOP,
  SearchArt,
  TRAY_LOOP,
  TrayArt,
  type Loop,
} from "./art";
import { useCardLoop } from "./loop";
import "./cards.css";

/**
 * "More than a taskbar." (round 16, Figma 478:30104, "Home - 1440 - Goes
 * further"), on the light page between "Useful every day" and the widgets.
 * Eight raised cards, four to a row from 1360px (the frame's 302 x 336 at
 * 1440, a 260 x 200 picture, then the name and one line), two to a row from
 * 640px and one under the other on phones (Home 390's patterns: 16px sides,
 * 16 between cards, the same H3 and Small styles). The note under the grid
 * says which parts the Windows taskbar never had.
 *
 * Round 25: seven pictures play a short loop of the real states (art.tsx; one
 * shared clock in loop.ts, the motion in cards.css): the Scenes go round their
 * wallpapers and accents, the Island morphs through its states, Search types
 * "fig" and its results appear, the Control Center switches tiles, the tray
 * gives up Slack to the dock, Kaleo's toasts rise and leave, and the pointer hovers
 * window previews, and the main screen's dock auto-hides and comes back. Only
 * transform and opacity move. The cards take turns, one at a time and only on
 * screen (on phones the most visible one; from 768px the turn goes round the
 * grid), and under reduced motion each shows one still state. Round 25c: Search,
 * Control Center, Window previews and Out of the way are simplified drawings at
 * their real size, not shrunk UI. The whole section is a
 * deferred chunk (Experience.tsx).
 *
 * Accent: while no Scene is on, the cards wear Focus's green as the frame
 * does; the Scenes card wears each Scene's own accent as it goes round.
 * Once a Scene is on, everything else takes that Scene's accent.
 */

type Card = { title: string; line: string; art: ReactNode };

const NONE: readonly number[] = [];
const QUIET = ["transitionrun", "transitionstart", "transitionend", "transitioncancel", "animationstart", "animationiteration", "animationend", "animationcancel"];

/**
 * A picture well. With a loop, it runs on the shared clock (data-mtt-step on
 * this element); `children` may take the step for cards that render the real
 * parts. Under reduced motion it shows the loop's still step and never runs.
 */
function Art({ name, loop, back, children }: { name: string; loop?: Loop; back?: (step: number, reduced: boolean) => ReactNode; children: ReactNode | ((step: number, reduced: boolean) => ReactNode) }) {
  const { reduced } = useSceneFlags();
  const ref = useRef<HTMLDivElement>(null);
  const step = useCardLoop(ref, loop?.durs ?? NONE, { off: reduced || !loop, restAnywhere: !!loop?.restAnywhere, react: !!loop?.react });
  // The pictures' transition and animation events stop here: nothing above listens for them, and
  // each one would otherwise run React's root listener (a few dozen per step across the cards).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const stop = (e: Event) => e.stopPropagation();
    for (const t of QUIET) el.addEventListener(t, stop);
    return () => {
      for (const t of QUIET) el.removeEventListener(t, stop);
    };
  }, []);
  return (
    <div ref={ref} className="mtt-art" data-mtt={name} data-mtt-step={reduced && loop ? loop.still : undefined} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- one small painted wallpaper, shared by all eight */}
      <img src={LAKE} alt="" width={960} height={600} decoding="async" loading="lazy" draggable={false} className="mtt-wall" />
      {back?.(step, reduced)}
      <div className="mtt-stage">{typeof children === "function" ? children(step, reduced) : children}</div>
    </div>
  );
}

export function MoreThanTaskbarSection() {
  const { scene } = useScene();
  const accentScene = scene.id === "desktop" ? SCENE_BY_ID.focus : scene;
  const vars = {
    ...toneVars(accentScene.id),
    "--mtt-dark-mark": darkMark(accentScene.accent),
  } as CSSProperties;

  // Reduced motion: the Scenes card stills on the Scene that is on (0 is the desktop).
  const sceneStep = scene.id === "desktop" ? 0 : SCENES.findIndex((s) => s.id === scene.id) + 1;
  const scenesLoop: Loop = { ...SCENES_LOOP, still: String(sceneStep) };

  const cards: Card[] = [
    {
      title: "Scenes",
      line: "Seven moods. One key changes the wallpaper, the dock, the widgets and the accent.",
      art: (
        <Art name="scenes" loop={scenesLoop} back={(step, reduced) => (reduced ? sceneStep > 0 && <ScenesBack step={sceneStep} still /> : step >= 0 && <ScenesBack step={step} />)}>
          {(step, reduced) => <ScenesArt step={reduced ? sceneStep : Math.max(0, step)} still={reduced || step < 0} />}
        </Art>
      ),
    },
    {
      title: "Island",
      line: "Music, timers, charging and apps in one live shape at the top.",
      art: (
        <Art name="island" loop={ISLAND_LOOP}>
          {(step, reduced) => <IslandArt step={step} reduced={reduced} />}
        </Art>
      ),
    },
    {
      title: "Search in the dock",
      line: "Type to open apps, windows and commands, or work out a sum, without leaving what you do.",
      art: (
        <Art name="search" loop={SEARCH_LOOP}>
          <SearchArt />
        </Art>
      ),
    },
    {
      title: "Control Center",
      line: "Wi-Fi, Bluetooth, sound, brightness and battery in one panel.",
      art: (
        <Art name="control" loop={CC_LOOP}>
          {(step, reduced) => <ControlArt step={step} reduced={reduced} />}
        </Art>
      ),
    },
    {
      title: "Tray",
      line: "Hidden icons in a grid. Drag one out to pin it.",
      art: (
        <Art name="tray" loop={TRAY_LOOP}>
          <TrayArt />
        </Art>
      ),
    },
    {
      title: "Notifications",
      line: "Timer and Focus toasts rise from the dock. The bell lists Windows notifications by app, with access on.",
      art: (
        <Art name="notes" loop={NOTE_LOOP}>
          <NotificationArt />
        </Art>
      ),
    },
    {
      title: "Window previews",
      line: "Hover an app to see every window, close one from the card.",
      art: (
        <Art name="previews" loop={PREVIEWS_LOOP}>
          {(_, reduced) => <PreviewsArt reduced={reduced} />}
        </Art>
      ),
    },
    {
      // Owner, 2026-12-22: a name true for v1 (the dock runs on the main screen only); it was "Every screen".
      title: "Out of the way",
      line: "Auto-hide gives a window the whole screen.",
      art: (
        <Art name="screens" loop={SCREENS_LOOP}>
          <ScreensArt />
        </Art>
      ),
    },
  ];

  return (
    <section id="more" aria-labelledby="more-title" className={`${SECTION_LIGHT} mtt`} data-tone="light">
      <SectionHeader id="more-title" className="mtt-head" wide title="It does your taskbar's job, then a lot more" sub="Search, the tray, notifications and window previews, plus Scenes, the Island and Control Center. All of it in one dock." />
      {/* Round 25c: the cards' pictures are drawn Scenes, so their accent stays on them (the grid), not the section. */}
      <ul className="mtt-grid" style={vars}>
        {cards.map((c) => (
          <li key={c.title} className="mtt-card">
            {c.art}
            <div className="flex flex-col gap-1.5">
              <h3 className="t-h3 text-[var(--kd-ink-primary)]">{c.title}</h3>
              <p className="t-small text-[var(--kd-ink-secondary)]">{c.line}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="t-small mt-10 text-[var(--kd-ink-secondary)] md:mt-14">Not in the Windows taskbar: Scenes, the Island, search in the dock. Better than it: the other five.</p>
    </section>
  );
}

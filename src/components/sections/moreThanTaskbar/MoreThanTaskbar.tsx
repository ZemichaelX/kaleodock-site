"use client";

import type { CSSProperties, ReactNode } from "react";
import { SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { darkMark, toneVars } from "@/components/sections/teaser/tone";
import { SCENE_BY_ID } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { ControlArt, IslandArt, LAKE, NotificationArt, PreviewsArt, ScenesArt, ScreensArt, SearchArt, TrayArt } from "./art";

/**
 * "More than a taskbar." (round 16, Figma 478:30104, "Home - 1440 - Goes
 * further"), on the light page between "Useful every day" and the widgets.
 * Eight raised cards, four to a row from 1360px (the frame's 302 x 336 at
 * 1440, a 260 x 200 picture, then the name and one line), two to a row from
 * 640px and one under the other on phones (Home 390's patterns: 16px sides,
 * 16 between cards, the same H3 and Small styles). The note under the grid
 * says which parts the Windows taskbar never had.
 *
 * The pictures are still: no loops but the Island's waveform (which pauses
 * off screen and under reduced motion, like every Island on the site). The
 * whole section is a deferred chunk (Experience.tsx).
 *
 * Accent: while no Scene is on, the cards wear Focus's green as the frame
 * does; the Scene keys pill shows the Scene that is on, in its own accent.
 * Once a Scene is on, everything takes that Scene's accent.
 */

type Card = { title: string; line: string; art: ReactNode };

function Art({ children }: { children: ReactNode }) {
  return (
    <div className="mtt-art" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- one small painted wallpaper, shared by all eight */}
      <img src={LAKE} alt="" width={960} height={600} decoding="async" loading="lazy" draggable={false} className="mtt-wall" />
      <div className="mtt-stage">{children}</div>
    </div>
  );
}

export function MoreThanTaskbarSection() {
  const { scene } = useScene();
  const accentScene = scene.id === "desktop" ? SCENE_BY_ID.focus : scene;
  const current = scene.id === "desktop" ? "Desktop" : scene.name;
  const vars = {
    ...toneVars(accentScene.id),
    "--mtt-dark-mark": darkMark(accentScene.accent),
    "--mtt-scene-mark": darkMark(scene.accent),
  } as CSSProperties;

  const cards: Card[] = [
    { title: "Scenes", line: "Seven moods. One key changes the wallpaper, the dock, the widgets and the accent.", art: <ScenesArt current={current} /> },
    { title: "Island", line: "Music, timers, charging and apps in one live shape at the top.", art: <IslandArt /> },
    { title: "Search in the dock", line: "Type to open apps, files and commands without leaving what you do.", art: <SearchArt /> },
    { title: "Control Center", line: "Wi-Fi, Bluetooth, sound, brightness and battery in one panel.", art: <ControlArt /> },
    { title: "Tray", line: "Hidden icons in a grid. Drag one out to pin it.", art: <TrayArt /> },
    { title: "Notifications", line: "Toasts rise from the dock, the list groups by app, Do not disturb in one switch.", art: <NotificationArt /> },
    { title: "Window previews", line: "Hover an app to see every window, close one from the card.", art: <PreviewsArt /> },
    { title: "Every screen", line: "A full dock on the main screen, a compact one on the rest, hidden in full screen.", art: <ScreensArt /> },
  ];

  return (
    <section id="more" aria-labelledby="more-title" className={`${SECTION_LIGHT} mtt`} data-tone="light" style={vars}>
      <SectionHeader id="more-title" className="mtt-head" title="More than a taskbar." sub="Everything the Windows taskbar does, then the parts it never had. All of it in one dock." />
      <ul className="mtt-grid">
        {cards.map((c) => (
          <li key={c.title} className="mtt-card">
            <Art>{c.art}</Art>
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

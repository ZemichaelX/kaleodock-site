"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { Panel } from "@/components/sections/control/Panel";
import { dispatchCC, useCCState } from "@/components/sections/control/store";
import { IslandStack } from "@/components/sections/everyday/IslandStack";
import { KeepAwake, PastaTimer, QuickNote } from "@/components/sections/everyday/Tools";
import { SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { toneClass, toneVars } from "@/components/sections/teaser/tone";
import { SCENE_BY_ID, wallpaperCss } from "@/lib/scenes";
import { DeskWallImg } from "@/components/sections/wallpapers/DeskWallImg";
import { SECTION_WALL } from "@/lib/sectionWalls";
import { subjectVars } from "@/lib/wallCrop";
import "@/components/sections/wallpapers/wallCrop.css";

/**
 * "Useful every day" (round 14, Figma 124:398 / 127:1307), on the light page:
 * two cards side by side, the Island (a stack of its moments) and Control
 * Center (the real panel, shared with the hero dock's quick settings), each on
 * Focus's wallpaper (Sage stones, round 17), then "Tools in the dock" with three small widgets
 * that work. On phones the Island stack leads, then two of the tools, then
 * Control Center under its own heading.
 */

/** Focus, the section's wallpaper (lib/sectionWalls.ts: control). */
const WALL = SECTION_WALL.control;
/** Round 25c: the stones' box in Focus's desk crops (wallCrop.ts). */
const WALL_SUBJECT = subjectVars(SCENE_BY_ID[WALL].image!, ["desk", "deskphone"]);

function Well({ className = "", children, label }: { className?: string; children: ReactNode; label?: string }) {
  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
      data-every-pic=""
      className={`${toneClass("light")} relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: wallpaperCss(SCENE_BY_ID[WALL], "blur"), ...toneVars(WALL, "light") } as CSSProperties}
    >
      {/* Round 17: Focus's own wallpaper (Sage stones), the desk crop. Round 25c: re-cropped so the
          stones sit at the well's left edge, clear of the Island stack and the panel (wallCrop.css). */}
      <div className="wcrop every-wall absolute inset-0">
        <DeskWallImg id={SCENE_BY_ID[WALL].image!} frame={0.5} crop="desk" style={WALL_SUBJECT} className="wcrop-img" />
      </div>
      <div className="relative max-w-full">{children}</div>
    </div>
  );
}

function CardHead({ title, line, className = "" }: { title: string; line: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <h3 className="t-h3 text-[var(--page-ink)]">{title}</h3>
      <p className="t-body max-w-[520px] text-[var(--kd-ink-secondary)]">{line}</p>
    </div>
  );
}

function ControlCenterPanel() {
  const s = useCCState();
  const first = useRef<HTMLButtonElement>(null);
  return (
    <div role="group" aria-label="Control Center" className="kg w-[340px] max-w-full rounded-[20px]">
      <Panel s={s} dispatch={dispatchCC} firstRef={first} />
    </div>
  );
}

export function EverydaySection() {
  return (
    <section id="everyday" className={SECTION_LIGHT} data-tone="light">
      <SectionHeader
        className="r14-head"
        title="The things you check all day, one click away"
        wide
        sub={
          <>
            The Island shows what is happening now.<span className="max-md:hidden"> Timers, a note and Control Center sit in the dock.</span>
          </>
        }
      />

      {/* KD-158: one column the width of the screen on phones (the two tools below were 360px wide and stretched it at 320).
          KD-467: from 1024 up the two cards share their rows (subgrid): the headings in one row, the pictures in the
          next, one 24px gap in both, so a longer text can never push one picture down. Below 1024 unchanged. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-y-6">
        {/* The Island. On phones the card's chrome and heading drop away and the stack leads. */}
        <article className="every-card flex flex-col gap-6 max-md:contents lg:row-span-2 lg:grid lg:grid-rows-subgrid lg:gap-6" data-every-card="island">
          <CardHead className="max-md:hidden" title="The Island" line="A pill at the top of the screen that changes shape for the moment: music, a timer, charging, an app opening, Do not disturb." />
          <Well label="The Island's moments" className="h-[260px] rounded-[20px] md:h-[436px] lg:h-auto lg:min-h-[444px]">
            <IslandStack />
          </Well>
        </article>

        {/* Two of the tools sit between the cards on phones. */}
        <div className={`${toneClass("light")} flex flex-wrap justify-center gap-4 md:hidden`} style={toneVars(WALL, "light")}>
          <PastaTimer />
          <KeepAwake />
        </div>

        <article className="every-card flex flex-col gap-4 max-md:contents lg:row-span-2 lg:grid lg:grid-rows-subgrid lg:gap-6" data-every-card="control">
          <CardHead className="max-md:mt-6" title="Control Center" line="Wi-Fi, Bluetooth, sound, brightness, Do not disturb and Warm screen, one click from the dock." />
          {/* Phones (Figma 141:2857): the panel 16px from the wallpaper's edges, 20px from its top and bottom. */}
          <Well className="min-h-[404px] min-w-0 flex-1 rounded-[16px] px-4 py-5 max-[374px]:px-2 md:min-h-[444px] md:p-2 lg:rounded-[20px]">
            <ControlCenterPanel />
          </Well>
        </article>
      </div>

      <article className="every-card mt-14 flex items-center justify-between gap-8 max-md:hidden max-lg:flex-col max-lg:items-start">
        <CardHead title="Tools in the dock" line="Start a timer, keep the PC awake or see your note, right on the dock." className="max-w-[480px]" />
        <div className={`${toneClass("light")} flex shrink-0 gap-4`} style={toneVars(WALL, "light")}>
          <PastaTimer />
          <KeepAwake />
          <QuickNote />
        </div>
      </article>
    </section>
  );
}

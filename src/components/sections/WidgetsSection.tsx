"use client";

import { count } from "@/lib/count";
import { KitArrowRight16 } from "@/components/icons/kitset/KitArrowRight16";
import Link from "next/link";
import { Suspense, useState, type CSSProperties, type ReactNode } from "react";
import { SECTION_DARK, SectionHeader } from "@/components/sections/SectionHeader";
import { AddFromQuery } from "@/components/sections/catalog/AddFromQuery";
import { toneClass, toneVars } from "@/components/sections/teaser/tone";
import { useFitWidth } from "@/components/sections/teaser/useFitWidth";
import {
  BatteryHealthWidget,
  CalculatorWidget,
  CiWidget,
  ClaudeCodeWidget,
  ClockWidget,
  DevServersWidget,
  NetworkWidget,
  NowPlayingWidget,
  RatesWidget,
  ScreenTimeWidget,
  StreakWidget,
  TodosWidget,
  WeatherWidget,
} from "@/components/sections/teaser/widgets";
import { wallBlur, wallColor } from "@/lib/wallImages";
import { DeskWallImg } from "@/components/sections/wallpapers/DeskWallImg";
import { IN_THE_APP } from "@/lib/launch";
import { CATALOG_LAUNCH, CATALOG_TOTAL } from "@/lib/widgetCatalog";
import { SEL_GROUP } from "@/components/ui/Selected";

type Filter = "all" | "builders" | "utilities";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "builders", label: "Builders" },
  { id: "utilities", label: "Utilities" },
];

/** A widget on the desk: dimmed when the tab shows the other kind. */
function W({ kind, filter, className = "", children }: { kind: Exclude<Filter, "all">; filter: Filter; className?: string; children: ReactNode }) {
  const dim = filter !== "all" && filter !== kind;
  return (
    <div className={`wteaser-item ${className}`} data-dim={dim ? "" : undefined} inert={dim || undefined}>
      {children}
    </div>
  );
}

/**
 * Widgets teaser (round 14, Figma 124:515 / 127:1384): the count line, one
 * sentence, then a desk on Violet nebula (Code 04, round 23) with thirteen widgets at their
 * Figma sizes, and the way to /widgets. The tabs light up the Builders or the
 * Utilities on the desk and dim the rest. Phones show four of them.
 *
 * The headline is the launch claim with the exact counts (round 25, owner:
 * "121 widgets at launch, 224 designed"), from the catalogue's own counts
 * (CATALOG_LAUNCH, CATALOG_TOTAL in src/lib/widgetCatalog.ts), so it can't
 * drift from the list.
 */
export function WidgetsSection() {
  const [filter, setFilter] = useState<Filter>("all");
  const [fitRef, fit] = useFitWidth(344);

  const tabs = (
    <div role="radiogroup" aria-label="Show widgets" className={`kseg ${SEL_GROUP} flex h-7 items-center gap-0.5 rounded-[10px] p-0.5`}>
      {FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          role="radio"
          aria-checked={filter === f.id}
          onClick={() => {
            setFilter(f.id);
            count("Widget Category Opened", { category: f.id });
          }}
          className={`kseg-btn t-label h-6 rounded-[8px] px-3 ${filter === f.id ? "is-on" : ""}`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );

  // Round 23 (owner): the desk is Violet nebula (Code 04), also in the Code set on /wallpapers.
  const desk = "code-violet-nebula" as const;

  return (
    <section id="widgets" className={SECTION_DARK} data-tone="dark">
      <SectionHeader
        title={
          <>
            {CATALOG_LAUNCH} widgets {IN_THE_APP},
            <br />
            {CATALOG_TOTAL} designed
          </>
        }
        sub={
          <>
            In the dock or on the desktop.<span className="max-md:hidden"> Your GitHub, the music, the weather, your PC.</span> Each comes in S, M and L.
          </>
        }
        className="wteaser-head"
        aside={<div className="max-md:hidden">{tabs}</div>}
      />

      {/* The desk: Violet nebula (a Code wallpaper), the widgets centred on it. */}
      <div
        ref={fitRef}
        className={`wteaser-desk ${toneClass("dark")} relative overflow-hidden rounded-[20px] md:rounded-[28px]`}
        style={{ background: `url("${wallBlur(desk)}") center / cover no-repeat, ${wallColor(desk)}`, ...toneVars("code", "dark") } as CSSProperties}
      >
        {/* Round 23: Violet nebula, the desk crop (from its hero 1920, scripts/wallpapers-r23.mjs). */}
        <DeskWallImg id={desk} className="absolute inset-0 h-full w-full" />
        {/* Round 1R (#41 contrast, 1440 at y=8100): bright widget pictures in a nearly black section.
            Under the nav it is "mixed-dark" (lib/navBand.ts): the nav stays Dark, as over the rest
            of the section, with a stronger guard while the grid is under it (tone.css), since the
            55% guard went mid-grey over a light thumbnail (4.09:1). Not "mixed": a Light bar over
            this section is the full-width mid-grey slab round 25c ruled out. */}
        <div data-band="mixed-dark" className="wteaser-grid relative mx-auto" style={{ zoom: fit < 1 ? fit : undefined } as CSSProperties}>
          <W filter={filter} kind="builders" className="[grid-area:claude]">
            <ClaudeCodeWidget />
          </W>
          <W filter={filter} kind="builders" className="[grid-area:streak]">
            <StreakWidget />
          </W>
          <W filter={filter} kind="builders" className="[grid-area:dev] wt-more">
            <DevServersWidget />
          </W>
          <W filter={filter} kind="utilities" className="[grid-area:calc] wt-more">
            <CalculatorWidget />
          </W>
          <W filter={filter} kind="builders" className="[grid-area:ci] wt-more">
            <CiWidget />
          </W>
          <div className="flex gap-4 [grid-area:clock]">
            <W filter={filter} kind="utilities">
              <ClockWidget />
            </W>
            <W filter={filter} kind="utilities">
              <WeatherWidget />
            </W>
          </div>
          <W filter={filter} kind="utilities" className="[grid-area:music] wt-more">
            <NowPlayingWidget />
          </W>
          <W filter={filter} kind="utilities" className="[grid-area:rates]">
            <RatesWidget />
          </W>
          <div className="flex gap-4 [grid-area:pc] wt-more">
            <W filter={filter} kind="utilities">
              <ScreenTimeWidget />
            </W>
            <W filter={filter} kind="utilities">
              <BatteryHealthWidget />
            </W>
          </div>
          <W filter={filter} kind="utilities" className="[grid-area:net] wt-more">
            <NetworkWidget />
          </W>
          <W filter={filter} kind="utilities" className="[grid-area:todo] wt-more">
            <TodosWidget />
          </W>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-8 md:mt-12 md:flex-row-reverse md:items-center md:justify-between">
        <Link href="/widgets" className="ksite-btn t-button group flex h-[52px] items-center justify-center gap-2 rounded-[14px] px-5 md:w-fit">
          <KitArrowRight16 aria-hidden className="kd-arrow shrink-0" style={{ width: 16, height: 16 }} />
          See all widgets
        </Link>
        <p className="t-small text-[var(--page-ink-2)]">Sample numbers. Not affiliated with these companies.</p>
      </div>
      <Suspense fallback={null}>
        <AddFromQuery />
      </Suspense>
    </section>
  );
}

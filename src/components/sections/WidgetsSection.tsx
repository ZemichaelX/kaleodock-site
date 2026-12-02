"use client";

import { Suspense } from "react";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { WidgetCard, type WSize } from "@/components/widgets/Widgets";
import { AddFromQuery } from "@/components/sections/catalog/AddFromQuery";
import { FeaturedRow, SeeAll } from "@/components/sections/catalog/LandingCatalog";
import { WIDGET_COUNT_LINE } from "@/lib/widgetCatalog";
import type { WidgetId } from "@/lib/scenes";
import { wallpaperCss } from "@/lib/scenes";
import { useScene } from "@/lib/state";

/**
 * A bento of the six widgets at their real heights (M 176, L 368) on the
 * 8px grid. Four columns on desktop, two on tablets, one on phones.
 */
const BENTO: { id: WidgetId; size: WSize; place: string }[] = [
  { id: "weather", size: "L", place: "md:row-span-2 lg:col-start-1 lg:row-start-1" },
  { id: "clock", size: "M", place: "lg:col-start-2 lg:row-start-1" },
  { id: "pomodoro", size: "M", place: "lg:col-start-2 lg:row-start-2" },
  { id: "calendar", size: "L", place: "md:row-span-2 lg:col-start-3 lg:row-start-1" },
  { id: "nowplaying", size: "M", place: "lg:col-start-4 lg:row-start-1" },
  { id: "system", size: "M", place: "lg:col-start-4 lg:row-start-2" },
];

export function WidgetsSection() {
  const { scene } = useScene();
  return (
    <section id="widgets" className={SECTION}>
      <SectionHeader
        title={`${WIDGET_COUNT_LINE}.`}
        sub="Widgets sit in the dock next to your apps, or on the desktop. The six you'll reach for most are below, and each one works: start the timer, pause the music, check the weather."
      />
      <div className="rounded-[16px] p-3 md:p-6" style={{ background: wallpaperCss(scene) }}>
        <div className="grid grid-cols-1 gap-4 md:auto-rows-[176px] md:grid-cols-2 lg:grid-cols-4">
          {BENTO.map((b) => (
            <div key={b.id} className={`min-w-0 ${b.size === "L" ? "h-[368px] md:h-auto" : "h-[176px] md:h-auto"} ${b.place}`}>
              <WidgetCard id={b.id} size={b.size} />
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 max-w-[72ch] text-[12.5px] leading-[19px] text-[var(--page-ink-3)]">
        Clock, date and weather are live. Weather is for one fixed city, so the site never asks for your location; data by{" "}
        <a href="https://open-meteo.com/" className="underline underline-offset-2 hover:text-[var(--page-ink)]">
          Open-Meteo.com
        </a>
        . A website can&rsquo;t read your PC, so System and the calendar show sample data here. In the app they show yours.
      </p>
      {/* The catalogue itself lives on /widgets; here, one featured row and the way there. */}
      <FeaturedRow />
      <SeeAll />
      <Suspense fallback={null}>
        <AddFromQuery />
      </Suspense>
    </section>
  );
}

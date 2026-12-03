"use client";

import { ArrowRight16Regular } from "@fluentui/react-icons";
import Link from "next/link";
import { Suspense } from "react";
import { SECTION_Y, SectionHeader } from "@/components/sections/SectionHeader";
import { AddFromQuery } from "@/components/sections/catalog/AddFromQuery";
import { WidgetWall } from "@/components/sections/wall/WidgetWall";
import { CATALOG_CATEGORIES, CATALOG_LAUNCH, CATALOG_TOTAL, NOT_AFFILIATED, WIDGET_COUNT_LINE } from "@/lib/widgetCatalog";

/**
 * Widgets, in one section (round 8): the count line, one sentence, then a
 * living wall of real widgets with chips to filter it. Click one to open it
 * large; six of them work right there. Ends with the way to /widgets.
 *
 * The one section that isn't wholly on the site container: the wall runs edge
 * to edge, while the header, the chips and the closing line sit on the
 * container (.site-wrap), like every other section.
 */
export function WidgetsSection() {
  return (
    <section id="widgets" className={SECTION_Y}>
      <div className="site-wrap">
        <SectionHeader
          title={`${WIDGET_COUNT_LINE}.`}
          sub="Widgets sit in the dock next to your apps, or on the desktop. Your GitHub, the music, the weather, your PC. Click one to open it."
        />
      </div>
      <WidgetWall />
      <div className="site-wrap mt-5 flex flex-col gap-6 md:flex-row md:items-start md:justify-between md:gap-10">
        <p className="max-w-[70ch] text-[12px] leading-[18px] text-[var(--page-ink-3)]">
          Sample numbers. {NOT_AFFILIATED} Weather is live for New York, data by{" "}
          <a href="https://open-meteo.com/" className="underline underline-offset-2 hover:text-[var(--page-ink)]">
            Open-Meteo.com
          </a>
          . Clock, weather, music, the focus timer, Today and CPU work in the panel; in the app every widget shows your own numbers.
        </p>
        <Link href="/widgets" className="wwall-cta group flex h-11 w-fit shrink-0 items-center gap-2 rounded-[12px] px-4 text-[14px] font-semibold">
          See all {CATALOG_TOTAL} widgets
          <span className="wwall-cta-meta font-normal tabular-nums">
            {CATALOG_CATEGORIES.length} categories, {CATALOG_LAUNCH} at launch
          </span>
          <ArrowRight16Regular aria-hidden className="wwall-cta-arrow" />
        </Link>
      </div>
      <Suspense fallback={null}>
        <AddFromQuery />
      </Suspense>
    </section>
  );
}

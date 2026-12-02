"use client";

import {
  Airplane16Regular,
  CalendarLtr16Regular,
  ChevronDown16Regular,
  ChevronUp16Regular,
  Clock16Regular,
  Code16Regular,
  Color16Regular,
  Desktop16Regular,
  Games16Regular,
  Heart16Regular,
  Home16Regular,
  Money16Regular,
  MusicNote216Regular,
  News16Regular,
  TaskListSquareLtr16Regular,
  Video16Regular,
  WeatherPartlyCloudyDay16Regular,
} from "@fluentui/react-icons";
import { motion } from "framer-motion";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useScene } from "@/lib/state";
import { CATALOG_LAUNCH, WIDGET_CATALOG, type WidgetCategory } from "@/lib/widgetCatalog";

const ICON: Record<WidgetCategory, ReactNode> = {
  Time: <Clock16Regular />,
  Weather: <WeatherPartlyCloudyDay16Regular />,
  Music: <MusicNote216Regular />,
  Calendar: <CalendarLtr16Regular />,
  System: <Desktop16Regular />,
  Productivity: <TaskListSquareLtr16Regular />,
  Gaming: <Games16Regular />,
  Streaming: <Video16Regular />,
  Creative: <Color16Regular />,
  Code: <Code16Regular />,
  Health: <Heart16Regular />,
  Home: <Home16Regular />,
  Money: <Money16Regular />,
  Travel: <Airplane16Regular />,
  News: <News16Regular />,
};

/** Grouped by category, in catalogue order. */
const GROUPS = (() => {
  const out: { category: WidgetCategory; items: typeof WIDGET_CATALOG }[] = [];
  for (const w of WIDGET_CATALOG) {
    const g = out.find((x) => x.category === w.category);
    if (g) g.items.push(w);
    else out.push({ category: w.category, items: [w] });
  }
  return out;
})();
const TOTAL = WIDGET_CATALOG.length;

/**
 * The full catalogue under the bento: small tiles grouped by category. About
 * three rows show at first, fading out above "Show more"; each click reveals
 * the next batch, and at the end the button becomes "Show less".
 */
export function WidgetCatalog() {
  const { reduced } = useScene();
  const grid = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(6);
  const [batches, setBatches] = useState(1);

  // Three rows per batch, whatever the column count.
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () => {
      const n = getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length;
      if (n) setCols(n);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const batch = cols * 3;
  const shown = Math.min(TOTAL, batch * batches);
  const more = shown < TOTAL;

  // Cut the groups at `shown` tiles, keeping each tile's index for the fade-in.
  const visible = useMemo(() => {
    let left = shown;
    let i = 0;
    const out: { category: WidgetCategory; items: { w: (typeof WIDGET_CATALOG)[number]; i: number }[] }[] = [];
    for (const g of GROUPS) {
      if (left <= 0) break;
      const items = g.items.slice(0, left).map((w) => ({ w, i: i++ }));
      i += g.items.length - items.length;
      left -= items.length;
      out.push({ category: g.category, items });
    }
    return out;
  }, [shown]);

  return (
    <div ref={top} className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-display text-[22px] font-medium tracking-[-0.015em] text-[var(--page-ink)] md:text-[26px]">The full catalogue</h3>
        <p className="text-[13px] text-[var(--page-ink-3)] tabular-nums">
          {CATALOG_LAUNCH} at launch, {TOTAL - CATALOG_LAUNCH} coming soon, more every month
        </p>
      </div>

      <div className="relative mt-5">
        <div className="space-y-6">
          {visible.map((g, gi) => (
            <section key={g.category} aria-label={g.category}>
              <h4 className="mb-2.5 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-3)]">
                {g.category}
                <span className="h-px flex-1 bg-[var(--page-line)]" />
              </h4>
              <div ref={gi === 0 ? grid : undefined} className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2">
                {g.items.map(({ w, i }) => (
                  <motion.div
                    key={w.name}
                    className={`catalog-tile flex min-w-0 items-center gap-2.5 rounded-[12px] px-2.5 py-2 ${w.launch ? "" : "is-soon"}`}
                    initial={reduced || i < batch ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: reduced ? 0 : Math.min(0.4, (i % batch) * 0.012) }}
                  >
                    <span className="catalog-icon grid h-7 w-7 shrink-0 place-items-center rounded-[8px] [&>svg]:h-4 [&>svg]:w-4">{ICON[w.category]}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium leading-[16px] text-[var(--page-ink)]">{w.name}</span>
                      {!w.launch && <span className="mt-0.5 block text-[10.5px] font-semibold leading-[12px] text-[var(--page-ink-3)]">Coming soon</span>}
                    </span>
                  </motion.div>
                ))}
              </div>
            </section>
          ))}
        </div>
        {/* Fade into the button while there's more. */}
        {more && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[var(--page)]" aria-hidden />}
      </div>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => {
            if (more) setBatches((b) => b + 1);
            else {
              setBatches(1);
              top.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
            }
          }}
          aria-expanded={!more}
          className="btn-page-ghost flex h-10 items-center gap-1.5 rounded-[12px] px-4 text-[13.5px] font-semibold"
        >
          {more ? (
            <>
              Show more <span className="font-normal text-[var(--page-ink-3)] tabular-nums">({TOTAL - shown})</span>
              <ChevronDown16Regular />
            </>
          ) : (
            <>
              Show less <ChevronUp16Regular />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

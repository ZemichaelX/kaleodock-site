"use client";

import { ChevronDown16Regular, ChevronUp16Regular } from "@fluentui/react-icons";
import { motion } from "framer-motion";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CatalogMini, hasMini } from "@/components/sections/CatalogMini";
import { useScene } from "@/lib/state";
import { CATALOG_LAUNCH, WIDGET_CATALOG, type WidgetCategory } from "@/lib/widgetCatalog";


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

// Every widget in the catalogue needs its own preview.
const NO_PREVIEW = WIDGET_CATALOG.filter((w) => !hasMini(w.name)).map((w) => w.name);
if (NO_PREVIEW.length) throw new Error(`Widget catalogue entries without a preview: ${NO_PREVIEW.join(", ")}`);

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
              <div ref={gi === 0 ? grid : undefined} className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5">
                {g.items.map(({ w, i }) => (
                  <motion.div
                    key={w.name}
                    className={`catalog-tile flex min-w-0 flex-col gap-2 rounded-[12px] p-1.5 pb-2.5 ${w.launch ? "" : "is-soon"}`}
                    initial={reduced || i < batch ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: reduced ? 0 : Math.min(0.4, (i % batch) * 0.012) }}
                  >
                    <CatalogMini name={w.name} />
                    <span className="flex min-w-0 flex-col items-start gap-1 px-1.5">
                      <span className="line-clamp-2 text-[13px] font-medium leading-[16px] text-[var(--page-ink)]">{w.name}</span>
                      {!w.launch && <span className="catalog-soon rounded-[6px] px-1.5 py-0.5 text-[10.5px] font-semibold leading-[13px]">Coming soon</span>}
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

"use client";

import { ChevronDown16Regular, ChevronUp16Regular } from "@fluentui/react-icons";
import { motion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { hasMini } from "@/components/sections/CatalogMini";
import { CatalogSearch, CategoryRail, CategoryTabs, type NavItem, type NavKey } from "@/components/sections/catalog/CatalogNav";
import { CatalogTile, FeaturedCard } from "@/components/sections/catalog/CatalogTile";
import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { scrollToY } from "@/lib/smoothScroll";
import { useMedia, useScene } from "@/lib/state";
import { CATALOG_CATEGORIES, CATALOG_LAUNCH, SHAPE_AREA, WIDGET_CATALOG, type CatalogWidget, type WidgetCategory } from "@/lib/widgetCatalog";

const TOTAL = WIDGET_CATALOG.length;

// Every widget in the catalogue needs its own preview.
const NO_PREVIEW = WIDGET_CATALOG.filter((w) => !hasMini(w.name)).map((w) => w.name);
if (NO_PREVIEW.length) throw new Error(`Widget catalogue entries without a preview: ${NO_PREVIEW.join(", ")}`);

const BY_CATEGORY = new Map<WidgetCategory, CatalogWidget[]>(CATALOG_CATEGORIES.map((c) => [c, WIDGET_CATALOG.filter((w) => w.category === c)]));

/** Words in any order, each found in the name or the category. */
function matches(w: CatalogWidget, words: string[]) {
  const hay = `${w.name} ${w.category}`.toLowerCase();
  return words.every((x) => hay.includes(x));
}

/**
 * The columns the masonry has at a width. Mirrors the grid's own maths so
 * "about two rows" can be counted before render.
 */
function columnsFor(width: number) {
  const narrow = width < 600;
  const min = narrow ? 132 : 150;
  const gap = narrow ? 10 : 12;
  return Math.max(2, Math.floor((width + gap) / (min + gap)));
}

/** The widgets shown before "Show more": about two rows' worth of cells, in order, skipping any that would overflow. */
function firstRows(items: CatalogWidget[], cols: number) {
  let left = cols * 2;
  const out: CatalogWidget[] = [];
  for (const w of items) {
    const a = SHAPE_AREA[w.shape];
    if (a <= left) {
      out.push(w);
      left -= a;
    }
    if (left <= 0) break;
  }
  return out;
}

/** While a click scrolls the page, the rail keeps the clicked category instead of following the scroll. */
function holdRail(ref: { current: number }) {
  ref.current = performance.now() + 1200;
}
function held(ref: { current: number }) {
  return performance.now() < ref.current;
}

const slug = (c: string) => `catalog-${c.toLowerCase()}`;

/* The category in view, outside React state so only the navigation re-renders. */
let activeNow: NavKey = "All";
const activeListeners = new Set<() => void>();
function setActiveNav(k: NavKey) {
  if (k === activeNow) return;
  activeNow = k;
  activeListeners.forEach((fn) => fn());
}
function useActiveNav(): NavKey {
  return useSyncExternalStore(
    (cb) => {
      activeListeners.add(cb);
      return () => activeListeners.delete(cb);
    },
    () => activeNow,
    () => "All" as NavKey,
  );
}
function ActiveRail(props: { items: NavItem[]; onPick: (k: NavKey) => void }) {
  return <CategoryRail {...props} active={useActiveNav()} />;
}
function ActiveTabs({ tabsRef, ...props }: { tabsRef: React.Ref<HTMLDivElement>; items: NavItem[]; onPick: (k: NavKey) => void; reduced: boolean }) {
  return <CategoryTabs ref={tabsRef} {...props} active={useActiveNav()} />;
}

/**
 * The full catalogue under the bento, as a browser: a sticky category rail
 * (tabs on small screens), search, a featured row per category, then every
 * widget at its real shape in a dense masonry with "Show more" per category.
 */
export function WidgetCatalog() {
  const { reduced } = useScene();
  const desktop = useMedia("(min-width: 1024px)", true);
  const [query, setQuery] = useState("");
  const words = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const searching = words.length > 0;
  const [expanded, setExpanded] = useState<ReadonlySet<WidgetCategory>>(new Set());
  // The category in view lives in a tiny store that only the rail and the tabs
  // read: changing it while scrolling must not re-render every preview.

  const [cols, setCols] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const sections = useRef(new Map<WidgetCategory, HTMLElement>());
  const hold = useRef(0);

  // Column count from the content width. Resize only; never on scroll.
  useLayoutEffect(() => {
    const el = content.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCols(columnsFor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = cols ?? 6;

  const groups = useMemo(
    () =>
      CATALOG_CATEGORIES.map((category) => {
        const all = BY_CATEGORY.get(category) ?? [];
        const items = searching ? all.filter((w) => matches(w, words)) : all;
        return { category, all, items };
      }),
    [searching, words],
  );
  const found = groups.reduce((s, g) => s + g.items.length, 0);

  const nav: NavItem[] = useMemo(() => [{ key: "All", count: searching ? found : TOTAL }, ...groups.map((g) => ({ key: g.category, count: g.items.length }))], [groups, found, searching]);

  // The rail follows the category in a band near the top of the viewport.
  useEffect(() => {
    const els = CATALOG_CATEGORIES.map((c) => sections.current.get(c)).filter((x): x is HTMLElement => !!x && x.isConnected);
    if (!els.length) return;
    const inBand = new Map<Element, boolean>();
    let firstBelow = false;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          inBand.set(e.target, e.isIntersecting);
          if (e.target === els[0]) firstBelow = !e.isIntersecting && !!e.rootBounds && e.boundingClientRect.top > e.rootBounds.bottom;
        }
        if (held(hold)) return;
        const hit = els.find((el) => inBand.get(el));
        if (hit) setActiveNav(hit.dataset.category as WidgetCategory);
        else if (firstBelow) setActiveNav("All");
      },
      { rootMargin: "-22% 0px -68% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [groups]);

  // While the page scrolls, the previews ignore the pointer: content sliding
  // under a resting mouse would otherwise hover, lift and repaint tiles every frame.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let t = 0;
    const on = () => {
      if (!el.hasAttribute("data-scrolling")) el.setAttribute("data-scrolling", "");
      window.clearTimeout(t);
      t = window.setTimeout(() => el.removeAttribute("data-scrolling"), 160);
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      window.clearTimeout(t);
    };
  }, []);

  // A tapped preview keeps its action open until a tap lands elsewhere.
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.(".cat-tile")) setOpen(null);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  const offset = useCallback(() => (desktop ? 24 : (tabs.current?.offsetHeight ?? 52) + 12), [desktop]);

  const jump = useCallback(
    (el: Element | null | undefined) => {
      if (!el) return;
      scrollToY(el.getBoundingClientRect().top + window.scrollY - offset());
    },
    [offset],
  );

  const pick = (k: NavKey) => {
    setActiveNav(k);
    holdRail(hold);
    jump(k === "All" ? content.current : sections.current.get(k));
  };

  const search = (v: string) => {
    const wasEmpty = !query.trim();
    setQuery(v);
    setOpen(null);
    // Starting a search from far down the catalogue: bring the results into view.
    if (wasEmpty && v.trim() && content.current && content.current.getBoundingClientRect().top < 0) {
      holdRail(hold);
      setActiveNav("All");
      jump(content.current);
    }
  };

  const toggle = (c: WidgetCategory) => {
    const was = expanded.has(c);
    setExpanded((s) => {
      const next = new Set(s);
      if (was) next.delete(c);
      else next.add(c);
      return next;
    });
    // Collapsing from below: go back to the category's top.
    const el = sections.current.get(c);
    if (was && el && el.getBoundingClientRect().top < 0) {
      holdRail(hold);
      jump(el);
    }
  };

  return (
    <div ref={root} className="mt-14" style={cols ? ({ "--cat-cols": cols } as CSSProperties) : undefined} data-catalog>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-display text-[22px] font-medium tracking-[-0.015em] text-[var(--page-ink)] md:text-[26px]">The full catalogue</h3>
        <p className="text-[13px] text-[var(--page-ink-3)] tabular-nums">
          {CATALOG_LAUNCH} at launch, {TOTAL - CATALOG_LAUNCH} coming soon, more every month
        </p>
      </div>

      <div className="mt-6 lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[232px_minmax(0,1fr)] xl:gap-12">
        {/* Desktop rail. */}
        {desktop && (
          <aside className="cat-rail sticky top-6 flex max-h-[calc(100svh-48px)] flex-col gap-4 self-start">
            <CatalogSearch value={query} onChange={search} total={TOTAL} />
            <div className="min-h-0 overflow-y-auto pb-24" data-lenis-prevent>
              <ActiveRail items={nav} onPick={pick} />
            </div>
          </aside>
        )}

        <div className="min-w-0">
          {!desktop && (
            <>
              <CatalogSearch value={query} onChange={search} total={TOTAL} />
              <ActiveTabs tabsRef={tabs} items={nav} onPick={pick} reduced={reduced} />
            </>
          )}

          <div ref={content} id="catalog-results" className="cat-browser scroll-mt-6 pt-2 lg:pt-0">
            <p className="sr-only" aria-live="polite">
              {searching ? (found ? `${found} widget${found === 1 ? "" : "s"} match ${query.trim()}` : `No widgets match ${query.trim()}`) : ""}
            </p>
            {searching && found > 0 && (
              <p className="mb-5 text-[13px] text-[var(--page-ink-2)]">
                <span className="font-semibold text-[var(--page-ink)] tabular-nums">{found}</span> {found === 1 ? "widget matches" : "widgets match"} &ldquo;{query.trim()}&rdquo;
              </p>
            )}
            {searching && found === 0 && (
              <div className="cat-empty flex flex-col items-start gap-3 rounded-[16px] px-6 py-10 md:px-8">
                <p className="font-display text-[20px] font-medium tracking-[-0.015em] text-[var(--page-ink)]">No widgets match &ldquo;{query.trim()}&rdquo;</p>
                <p className="max-w-[52ch] text-[13.5px] leading-[20px] text-[var(--page-ink-2)]">Try a shorter word, or a category like Weather, Music or Gaming.</p>
                <button type="button" onClick={() => search("")} className="btn-page-ghost mt-1 flex h-10 items-center rounded-[12px] px-4 text-[13.5px] font-semibold">
                  Clear search
                </button>
              </div>
            )}

            <div className="flex flex-col gap-12 md:gap-14">
              {groups.map((g) => {
                if (!g.items.length) return null;
                const featured = searching ? [] : g.items.filter((w) => w.featured);
                const rest = searching ? g.items : g.items.filter((w) => !w.featured);
                const isOpen = searching || expanded.has(g.category);
                const first = firstRows(rest, n);
                const shown = isOpen ? rest : first;
                const firstSet = new Set(first);
                const hidden = rest.length - first.length;
                const launch = g.all.filter((w) => w.launch).length;
                return (
                  <section
                    key={g.category}
                    id={slug(g.category)}
                    data-category={g.category}
                    aria-labelledby={`${slug(g.category)}-h`}
                    ref={(el) => {
                      if (el) sections.current.set(g.category, el);
                      else sections.current.delete(g.category);
                    }}
                  >
                    <LiveScope>
                    <header className="mb-4 flex items-baseline gap-3">
                      <h4 id={`${slug(g.category)}-h`} className="font-display text-[20px] font-medium tracking-[-0.015em] text-[var(--page-ink)]">
                        {g.category}
                      </h4>
                      <span className="text-[12.5px] text-[var(--page-ink-3)] tabular-nums">
                        {searching ? `${g.items.length} of ${g.all.length}` : launch === g.all.length ? `${g.all.length} widgets` : launch ? `${g.all.length} widgets, ${launch} at launch` : `${g.all.length} widgets, all coming soon`}
                      </span>
                      <span className="h-px flex-1 self-center bg-[var(--page-line)]" aria-hidden />
                    </header>

                    {featured.length > 0 && (
                      <div className="mb-3">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-3)]">Featured</p>
                        <div
                          className="cat-features -mx-4 -my-2 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 py-2 md:-mx-[max(24px,4vw)] md:scroll-px-[max(24px,4vw)] md:px-[max(24px,4vw)] lg:mx-0 lg:my-0 lg:grid lg:overflow-visible lg:px-0 lg:py-0"
                          style={{ "--feat": featured.length } as CSSProperties}
                        >
                          {featured.map((w) => (
                            <FeaturedCard key={w.name} w={w} />
                          ))}
                        </div>
                      </div>
                    )}

                    {shown.length > 0 && (
                      <div className="cat-grid">
                        {shown.map((w, i) => {
                          const fresh = isOpen && !searching && !firstSet.has(w);
                          return (
                            <motion.div
                              key={w.name}
                              className={`cat-cell cat-${w.shape}`}
                              initial={fresh && !reduced ? { opacity: 0, y: 8 } : false}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.32, delay: fresh ? Math.min(0.3, (i - first.length) * 0.025) : 0, ease: [0.2, 0.8, 0.2, 1] }}
                            >
                              <CatalogTile w={w} open={open === w.name} onOpen={() => setOpen(w.name)} />
                            </motion.div>
                          );
                        })}
                      </div>
                    )}

                    {!searching && hidden > 0 && (
                      <div className="mt-4 flex justify-center">
                        <button
                          type="button"
                          onClick={() => toggle(g.category)}
                          aria-expanded={isOpen}
                          aria-controls={slug(g.category)}
                          className="btn-page-ghost flex h-10 items-center gap-1.5 rounded-[12px] px-4 text-[13.5px] font-semibold"
                        >
                          {isOpen ? (
                            <>
                              Show less <ChevronUp16Regular aria-hidden />
                            </>
                          ) : (
                            <>
                              Show {hidden} more <span className="sr-only">{g.category} widgets</span>
                              <ChevronDown16Regular aria-hidden />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                    </LiveScope>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { ChevronDown16Regular } from "@fluentui/react-icons";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { hasMini } from "@/components/sections/CatalogMini";
import { CatalogSearch, CategoryRail, CategoryTabs, type NavItem, type NavKey } from "@/components/sections/catalog/CatalogNav";
import { CatalogTile, FeaturedCard } from "@/components/sections/catalog/CatalogTile";
import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { AddAsLink } from "@/components/sections/catalog/addLink";
import { scrollToY } from "@/lib/smoothScroll";
import { useMedia, useReducedMotion } from "@/lib/state";
import { anyBranded, CATALOG_CATEGORIES, CATALOG_TOTAL, NOT_AFFILIATED, WIDGET_CATALOG, type CatalogWidget, type WidgetCategory } from "@/lib/widgetCatalog";

// Every widget in the catalogue needs its own preview.
const NO_PREVIEW = WIDGET_CATALOG.filter((w) => !hasMini(w.name)).map((w) => w.name);
if (NO_PREVIEW.length) throw new Error(`Widget catalogue entries without a preview: ${NO_PREVIEW.join(", ")}`);

const BY_CATEGORY = new Map<WidgetCategory, CatalogWidget[]>(CATALOG_CATEGORIES.map((c) => [c, WIDGET_CATALOG.filter((w) => w.category === c)]));

/** A line under a category's name, where it needs one. */
const CATEGORY_NOTE: Partial<Record<WidgetCategory, string>> = {
  Builders: "For vibe coders, developers and founders: AI coding limits, repos, deploys, local servers and the numbers behind a launch.",
  Utilities: "The small tools you reach for all day: timers, your clipboard, notes and sums, and how your PC is holding up.",
  Social: "Your follower counts, next to your apps. YouTube at launch; X, Instagram and TikTok are on the way.",
  Trading: "Prices and alerts for the markets you watch. Crypto at launch; forex, stocks, market hours and MetaTrader 5 are on the way.",
};

/** Search results mount this many at a time, the next batch as the last one nears the screen. */
const BATCH = 24;

/** Words in any order, each found in the name, the category or a service it names. */
function matches(w: CatalogWidget, words: string[]) {
  const hay = `${w.name} ${w.category} ${w.brands?.join(" ") ?? ""}`.toLowerCase();
  return words.every((x) => hay.includes(x));
}

/**
 * The columns the masonry has at a width. Mirrors the grid's own maths, so
 * the CSS can place real shapes before the first paint.
 */
function columnsFor(width: number) {
  const narrow = width < 600;
  const min = narrow ? 132 : 150;
  const gap = narrow ? 10 : 12;
  return Math.max(2, Math.floor((width + gap) / (min + gap)));
}

const slug = (c: string) => c.toLowerCase();
const fromHash = (h: string) => CATALOG_CATEGORIES.find((c) => slug(c) === decodeURIComponent(h.replace(/^#/, "")).toLowerCase());

/** Builders, Trading and Social show sample numbers and real service names: say so, small. */
function SmallPrint({ items }: { items: CatalogWidget[] }) {
  if (!anyBranded(items)) return null;
  return <p className="mt-5 text-[12px] leading-[18px] text-[var(--page-ink-3)]">Previews show sample numbers. Service names and logos belong to their owners. {NOT_AFFILIATED}</p>;
}

/**
 * The full catalogue, for /widgets: a sticky category rail (tabs on small
 * screens) that shows one category at a time, and a search across all of
 * them. Only the chosen category's previews are mounted; search results
 * mount in batches. The category is kept in the address (#gaming).
 */
export function WidgetCatalog() {
  const reduced = useReducedMotion();
  const desktop = useMedia("(min-width: 1024px)", true);
  const [query, setQuery] = useState("");
  const words = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const searching = words.length > 0;
  const [cat, setCat] = useState<WidgetCategory>(CATALOG_CATEGORIES[0]);
  const [limit, setLimit] = useState(BATCH);

  const [cols, setCols] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLDivElement>(null);

  // The category in the address: on arrival, and when a link changes it.
  useEffect(() => {
    const read = () => {
      const c = fromHash(window.location.hash);
      if (c) setCat(c);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // Column count from the content width. Resize only; never on scroll.
  useLayoutEffect(() => {
    const el = content.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCols(columnsFor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

  // A search mounts its first batch; the rest follow as the end comes near.
  const shownGroups = useMemo(() => {
    if (!searching) return groups.filter((g) => g.category === cat);
    let left = limit;
    const out: typeof groups = [];
    for (const g of groups) {
      if (!g.items.length || left <= 0) continue;
      out.push({ ...g, items: g.items.slice(0, left) });
      left -= g.items.length;
    }
    return out;
  }, [groups, searching, cat, limit]);
  const pending = searching ? Math.max(0, found - limit) : 0;

  useEffect(() => {
    const el = more.current;
    if (!el || !pending) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLimit((n) => n + BATCH), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [pending, limit]);

  const nav: NavItem[] = useMemo(() => groups.map((g) => ({ key: g.category, count: g.items.length })), [groups]);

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

  // Back to the top of the results, only when they start above the screen (read once, on a click).
  const toResults = useCallback(() => {
    const el = content.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top >= 0) return;
    const offset = desktop ? 24 : (tabs.current?.offsetHeight ?? 52) + 12;
    scrollToY(top + window.scrollY - offset);
  }, [desktop]);

  // Picking a category shows it (and ends a search).
  const pick = (k: NavKey) => {
    if (k === "All") return;
    setCat(k);
    setQuery("");
    setOpen(null);
    setLimit(BATCH);
    try {
      window.history.replaceState(window.history.state, "", `#${slug(k)}`);
    } catch {
      // ignore: the address is a convenience
    }
    toResults();
  };

  const search = (v: string) => {
    const wasEmpty = !query.trim();
    setQuery(v);
    setOpen(null);
    setLimit(BATCH);
    if (wasEmpty && v.trim()) toResults();
  };

  const shownItems = shownGroups.flatMap((g) => g.items);

  return (
    <AddAsLink.Provider value={true}>
      <div ref={root} style={cols ? ({ "--cat-cols": cols } as CSSProperties) : undefined} data-catalog data-reduced={reduced ? "" : undefined}>
        <div className="lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[232px_minmax(0,1fr)] xl:gap-12">
          {/* Desktop rail. */}
          {desktop && (
            <aside className="cat-rail sticky top-6 flex max-h-[calc(100svh-48px)] flex-col gap-4 self-start">
              <CatalogSearch value={query} onChange={search} total={CATALOG_TOTAL} />
              <div className="min-h-0 overflow-y-auto pb-24" data-lenis-prevent>
                <CategoryRail items={nav} active={searching ? ("All" as NavKey) : cat} onPick={pick} />
              </div>
            </aside>
          )}

          <div className="min-w-0">
            {!desktop && (
              <>
                <CatalogSearch value={query} onChange={search} total={CATALOG_TOTAL} />
                <CategoryTabs ref={tabs} items={nav} active={searching ? ("All" as NavKey) : cat} onPick={pick} reduced={reduced} />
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
                  <p className="max-w-[52ch] text-[13.5px] leading-[20px] text-[var(--page-ink-2)]">Try a shorter word, a service like GitHub, or a category like Weather, Music or Gaming.</p>
                  <button type="button" onClick={() => search("")} className="btn-page-ghost mt-1 flex h-10 items-center rounded-[12px] px-4 text-[13.5px] font-semibold">
                    Clear search
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-12 md:gap-14">
                {shownGroups.map((g) => {
                  const featured = searching ? [] : g.items.filter((w) => w.featured);
                  const rest = searching ? g.items : g.items.filter((w) => !w.featured);
                  const launch = g.all.filter((w) => w.launch).length;
                  const note = searching ? undefined : CATEGORY_NOTE[g.category];
                  return (
                    <section key={g.category} id={`catalog-${slug(g.category)}`} data-category={g.category} aria-labelledby={`catalog-${slug(g.category)}-h`}>
                      <LiveScope>
                        <header className={note ? "mb-5" : "mb-4"}>
                          <div className="flex items-baseline gap-3">
                            <h2 id={`catalog-${slug(g.category)}-h`} className="font-display text-[22px] font-medium tracking-[-0.015em] text-[var(--page-ink)] md:text-[26px]">
                              {g.category}
                            </h2>
                            <span className="text-[12.5px] text-[var(--page-ink-3)] tabular-nums">
                              {searching
                                ? `${g.items.length} of ${g.all.length}`
                                : launch === g.all.length
                                  ? `${g.all.length} widgets`
                                  : launch
                                    ? `${g.all.length} widgets, ${launch} at launch`
                                    : `${g.all.length} widgets, all coming soon`}
                            </span>
                            <span className="h-px flex-1 self-center bg-[var(--page-line)]" aria-hidden />
                          </div>
                          {note && <p className="mt-1.5 max-w-[68ch] text-[14px] leading-[21px] text-[var(--page-ink-2)]">{note}</p>}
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

                        {rest.length > 0 && (
                          <div className="cat-grid">
                            {rest.map((w) => (
                              <div key={w.name} className={`cat-cell cat-${w.shape}`}>
                                <CatalogTile w={w} open={open === w.name} onOpen={() => setOpen(w.name)} />
                              </div>
                            ))}
                          </div>
                        )}
                        {!searching && <SmallPrint items={g.items} />}
                      </LiveScope>
                    </section>
                  );
                })}
              </div>

              {searching && pending > 0 && (
                <div ref={more} className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setLimit((n) => n + BATCH)}
                    className="btn-page-ghost flex h-10 items-center gap-1.5 rounded-[12px] px-4 text-[13.5px] font-semibold"
                  >
                    Show {Math.min(BATCH, pending)} more <ChevronDown16Regular aria-hidden />
                  </button>
                </div>
              )}
              {searching && <SmallPrint items={shownItems} />}
            </div>
          </div>
        </div>
      </div>
    </AddAsLink.Provider>
  );
}

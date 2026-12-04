"use client";

import { ChevronDown16Regular } from "@fluentui/react-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hasMini } from "@/components/sections/CatalogMini";
import { CatalogSearch } from "@/components/sections/catalog/CatalogNav";
import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { WallCard } from "@/components/sections/wall/WallCard";
import { WidgetDialog } from "@/components/sections/wall/WidgetDetail";
import { scrollToY } from "@/lib/smoothScroll";
import { useMedia } from "@/lib/state";
import {
  anyBranded,
  CATALOG_CATEGORIES,
  CATALOG_TOTAL,
  GROUP_OF,
  NOT_AFFILIATED,
  searchWords,
  WIDGET_CATALOG,
  WIDGET_GROUPS,
  widgetMatches,
  type CatalogWidget,
  type WidgetCategory,
  type WidgetGroup,
} from "@/lib/widgetCatalog";

// Every widget in the catalogue needs its own preview.
const NO_PREVIEW = WIDGET_CATALOG.filter((w) => !hasMini(w.name)).map((w) => w.name);
if (NO_PREVIEW.length) throw new Error(`Widget catalogue entries without a preview: ${NO_PREVIEW.join(", ")}`);

/** What the rail picks: everything, a chip group, or one category. */
type Pick = "All" | WidgetCategory | `group:${WidgetGroup}`;
type Launch = "all" | "launch" | "soon";

/** The fixed top nav's bottom edge (12px inset + 56px bar): sticky parts and jumps stop below it. */
const NAV_CLEAR = 68;

const CATS_IN_GROUP = new Map<WidgetGroup, WidgetCategory[]>(WIDGET_GROUPS.map((g) => [g, CATALOG_CATEGORIES.filter((c) => GROUP_OF[c] === g)]));

/** A line under a category's name, where it needs one. */
const CATEGORY_NOTE: Partial<Record<WidgetCategory, string>> = {
  Builders: "For vibe coders, developers and founders: AI coding limits, repos, deploys, local servers and the numbers behind a launch.",
  Utilities: "The small tools you reach for all day: timers, your clipboard, notes and sums, and how your PC is holding up.",
  Social: "Your follower counts, next to your apps. YouTube at launch; X, Instagram and TikTok are on the way.",
  Trading: "Prices and alerts for the markets you watch. Crypto at launch; forex, stocks, market hours and MetaTrader 5 are on the way.",
};

/** Widgets mount this many at a time, the next batch as the last one nears the screen. */
const BATCH = 36;

const slug = (c: string) => c.toLowerCase().replace(/\s+/g, "-");
function fromHash(h: string): Pick | null {
  const k = decodeURIComponent(h.replace(/^#/, "")).toLowerCase();
  if (!k) return null;
  const c = CATALOG_CATEGORIES.find((x) => slug(x) === k);
  if (c) return c;
  const g = WIDGET_GROUPS.find((x) => `group-${slug(x)}` === k);
  return g ? `group:${g}` : null;
}
const toHash = (p: Pick) => (p === "All" ? "" : p.startsWith("group:") ? `#group-${slug(p.slice(6))}` : `#${slug(p)}`);
const inPick = (w: CatalogWidget, p: Pick) => p === "All" || (p.startsWith("group:") ? w.group === p.slice(6) : w.category === p);
const launchOk = (w: CatalogWidget, l: Launch) => l === "all" || (l === "launch" ? w.launch : !w.launch);
const pickLabel = (p: Pick) => (p === "All" ? "All widgets" : p.startsWith("group:") ? `All ${p.slice(6).toLowerCase()}` : p);

/** Desktop: a sticky rail of chip groups and their categories, with counts. */
function Rail({ pick, onPick, count }: { pick: Pick; onPick: (p: Pick) => void; count: (p: Pick) => number }) {
  const btn = (p: Pick, label: string, sub = false) => (
    <button
      type="button"
      onClick={() => onPick(p)}
      aria-label={p.startsWith("group:") ? `All ${label.toLowerCase()} widgets, ${count(p)}` : undefined}
      aria-current={pick === p ? "true" : undefined}
      data-empty={count(p) === 0 || undefined}
      className={`cat-rail-btn flex h-8 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left ${sub ? "text-[13.5px]" : "text-[13.5px] font-semibold"}`}
    >
      <span className="cat-rail-dot h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden />
      <span className="flex-1 truncate">{label}</span>
      <span className="cat-rail-count tabular-nums text-[12px]">{count(p)}</span>
    </button>
  );
  return (
    <nav aria-label="Widget categories">
      <ul className="flex flex-col gap-0.5">
        <li>{btn("All", "All widgets")}</li>
        {WIDGET_GROUPS.map((g) => {
          const cats = CATS_IN_GROUP.get(g) ?? [];
          // A group of one category (Trading, Social) is just that category.
          if (cats.length === 1)
            return (
              <li key={g} className="mt-3">
                {btn(cats[0], g)}
              </li>
            );
          return (
            <li key={g} className="mt-3">
              {btn(`group:${g}`, g)}
              <ul className="mt-0.5 flex flex-col gap-0.5 pl-3">
                {cats.map((c) => (
                  <li key={c}>{btn(c, c, true)}</li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phones and tablets: the same picks as one row of chips, scrolled to keep the active one in view. */
function ChipRow({ pick, onPick, count }: { pick: Pick; onPick: (p: Pick) => void; count: (p: Pick) => number }) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const s = strip.current;
    const b = s?.querySelector<HTMLElement>(`[data-key="${CSS.escape(pick)}"]`);
    if (!s || !b) return;
    // The strip runs edge to edge with the container's padding inside it: keep the chip inside that padding.
    const pad = parseFloat(getComputedStyle(s).paddingLeft) || 16;
    const left = b.offsetLeft - s.offsetLeft - pad;
    const right = b.offsetLeft - s.offsetLeft + b.offsetWidth + pad - s.clientWidth;
    if (s.scrollLeft > left) s.scrollLeft = left;
    else if (s.scrollLeft < right) s.scrollLeft = right;
  }, [pick]);
  const items: { p: Pick; label: string }[] = [
    { p: "All", label: "All" },
    ...WIDGET_GROUPS.filter((g) => (CATS_IN_GROUP.get(g)?.length ?? 0) > 1).map((g) => ({ p: `group:${g}` as Pick, label: `All ${g.toLowerCase()}` })),
    ...CATALOG_CATEGORIES.map((c) => ({ p: c as Pick, label: c })),
  ];
  return (
    <div className="cat-tabs-bar wcat-bar sticky top-[68px] z-20 py-1">
      <nav aria-label="Widget categories">
        <div ref={strip} className="wcat-chips flex gap-1.5 overflow-x-auto overscroll-x-contain">
          {items.map(({ p, label }) => (
            <button
              key={p}
              type="button"
              data-key={p}
              onClick={() => onPick(p)}
              aria-current={pick === p ? "true" : undefined}
              data-empty={count(p) === 0 || undefined}
              className="wwall-chip flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium"
            >
              {label}
              <span className="wwall-chip-count tabular-nums text-[11.5px]">{count(p)}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

/** At launch / Coming soon, as a three-way switch with counts. */
function LaunchFilter({ value, onChange, counts }: { value: Launch; onChange: (l: Launch) => void; counts: Record<Launch, number> }) {
  const opts: [Launch, string][] = [
    ["all", "All"],
    ["launch", "At launch"],
    ["soon", "Coming soon"],
  ];
  return (
    <div role="radiogroup" aria-label="Launch status" className="wsize flex h-10 shrink-0 gap-1 rounded-[12px] p-1">
      {opts.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          tabIndex={value === k ? 0 : -1}
          data-launch={k}
          onClick={() => onChange(k)}
          onKeyDown={(e) => {
            const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const next = opts[(opts.findIndex(([x]) => x === value) + d + 3) % 3][0];
            onChange(next);
            (e.currentTarget.parentElement?.querySelector(`[data-launch="${next}"]`) as HTMLElement | null)?.focus();
          }}
          className="wsize-btn flex items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-semibold"
        >
          {label}
          <span className="wwall-chip-count tabular-nums text-[11.5px]">{counts[k]}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * The full catalogue, for /widgets: a sticky rail of groups and categories
 * with counts (a chip row on small screens), search across names,
 * categories and tags, an At launch / Coming soon switch, and a masonry of
 * real-size previews in the home wall's style. A preview opens a drawer with
 * its sizes, where it lives, what it needs and its launch status. Previews
 * mount in batches; categories far off screen skip rendering.
 */
export function WidgetCatalog() {
  const desktop = useMedia("(min-width: 1024px)", true);
  const [query, setQuery] = useState("");
  const words = useMemo(() => searchWords(query), [query]);
  const [launch, setLaunch] = useState<Launch>("all");
  const [pick, setPick] = useState<Pick>("All");
  const [limit, setLimit] = useState(BATCH);
  const [open, setOpen] = useState<CatalogWidget | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLDivElement>(null);

  // The pick in the address: on arrival, and when a link changes it.
  useEffect(() => {
    const read = () => {
      const p = fromHash(window.location.hash);
      if (p) setPick(p);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // Counts: the rail counts what the search and launch switch leave; the switch counts what the search and pick leave.
  const searched = useMemo(() => WIDGET_CATALOG.filter((w) => widgetMatches(w, words)), [words]);
  const pool = useMemo(() => searched.filter((w) => launchOk(w, launch)), [searched, launch]);
  const count = useCallback((p: Pick) => pool.reduce((n, w) => n + (inPick(w, p) ? 1 : 0), 0), [pool]);
  const launchCounts = useMemo(() => {
    const inP = searched.filter((w) => inPick(w, pick));
    return { all: inP.length, launch: inP.filter((w) => w.launch).length, soon: inP.filter((w) => !w.launch).length };
  }, [searched, pick]);

  const shown = useMemo(() => pool.filter((w) => inPick(w, pick)), [pool, pick]);
  const groups = useMemo(() => {
    let left = limit;
    const out: { category: WidgetCategory; items: CatalogWidget[]; total: number; atLaunch: number }[] = [];
    for (const c of CATALOG_CATEGORIES) {
      const all = shown.filter((w) => w.category === c);
      if (!all.length || left <= 0) continue;
      out.push({ category: c, items: all.slice(0, left), total: all.length, atLaunch: all.filter((w) => w.launch).length });
      left -= all.length;
    }
    return out;
  }, [shown, limit]);
  const pending = Math.max(0, shown.length - limit);

  // The next batch mounts as the end nears (a second observer backs up the margin one).
  useEffect(() => {
    const el = more.current;
    if (!el || !pending) return;
    const on = (es: IntersectionObserverEntry[]) => es.some((e) => e.isIntersecting) && setLimit((n) => n + BATCH);
    const ahead = new IntersectionObserver(on, { rootMargin: "800px 0px" });
    const here = new IntersectionObserver(on);
    ahead.observe(el);
    here.observe(el);
    return () => {
      ahead.disconnect();
      here.disconnect();
    };
  }, [pending, limit]);

  // While the page scrolls, the previews ignore the pointer, so content sliding under a resting mouse doesn't hover and lift.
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

  // Back to the top of the results, only when they start above the screen (read once, on a click).
  const toResults = useCallback(() => {
    const el = content.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top >= 0) return;
    scrollToY(top + window.scrollY - (desktop ? NAV_CLEAR + 20 : NAV_CLEAR + 64));
  }, [desktop]);

  const choose = (p: Pick) => {
    setPick(p);
    setLimit(BATCH);
    try {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${toHash(p)}`);
    } catch {
      // ignore: the address is a convenience
    }
    toResults();
  };
  const search = (v: string) => {
    const wasEmpty = !query.trim();
    setQuery(v);
    setLimit(BATCH);
    if (wasEmpty && v.trim()) toResults();
  };
  const switchLaunch = (l: Launch) => {
    setLaunch(l);
    setLimit(BATCH);
  };

  const onOpen = useCallback((w: CatalogWidget, el: HTMLElement) => {
    returnTo.current = el;
    setOpen(w);
  }, []);
  const onClose = useCallback(() => setOpen(null), []);

  const q = query.trim();
  const filtered = words.length > 0 || launch !== "all";
  const status = shown.length
    ? `${shown.length} widget${shown.length === 1 ? "" : "s"}${q ? ` match “${q}”` : ""}${launch === "launch" ? ", at launch" : launch === "soon" ? ", coming soon" : ""}${pick === "All" ? "" : ` in ${pickLabel(pick).replace(/^All /, "")}`}`
    : "";

  return (
    <div ref={root} className="wcat">
      <div className="lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-12">
        {desktop && (
          <aside className="sticky top-[92px] flex max-h-[calc(100svh-116px)] flex-col self-start">
            <div className="wcat-rail-scroll kd-scroll min-h-0 overflow-y-auto pb-24" data-lenis-prevent>
              <Rail pick={pick} onPick={choose} count={count} />
            </div>
          </aside>
        )}

        <div className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <CatalogSearch value={query} onChange={search} total={CATALOG_TOTAL} />
            </div>
            <LaunchFilter value={launch} onChange={switchLaunch} counts={launchCounts} />
          </div>
          {!desktop && <ChipRow pick={pick} onPick={choose} count={count} />}

          <div ref={content} id="catalog-results" className="pt-5 lg:pt-6">
            <p className="sr-only" aria-live="polite">
              {filtered ? status || `No widgets match${q ? ` “${q}”` : ""}` : ""}
            </p>
            {filtered && shown.length > 0 && (
              <p className="mb-5 text-[13px] text-[var(--page-ink-2)]">
                <span className="font-semibold tabular-nums text-[var(--page-ink)]">{shown.length}</span> {status.replace(/^\d+ /, "")}
              </p>
            )}
            {shown.length === 0 && (
              <div className="cat-empty flex flex-col items-start gap-3 rounded-[16px] px-6 py-10 md:px-8">
                <p className="font-display text-[20px] font-medium tracking-[-0.015em] text-[var(--page-ink)]">
                  No widgets match{q ? ` “${q}”` : ""}
                  {pick !== "All" ? ` in ${pickLabel(pick).replace(/^All /, "")}` : ""}
                </p>
                <p className="max-w-[52ch] text-[13.5px] leading-[20px] text-[var(--page-ink-2)]">
                  Try a shorter word, a service like GitHub, or what it does, like forecast, crypto or timer.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    search("");
                    switchLaunch("all");
                    choose("All");
                  }}
                  className="btn-page-ghost mt-1 flex h-10 items-center rounded-[12px] px-4 text-[13.5px] font-semibold"
                >
                  Show every widget
                </button>
              </div>
            )}

            <div className="flex flex-col gap-12 md:gap-14">
              {groups.map((g) => {
                const note = filtered ? undefined : CATEGORY_NOTE[g.category];
                return (
                  <section key={g.category} id={`catalog-${slug(g.category)}`} className="wcat-section" aria-labelledby={`catalog-${slug(g.category)}-h`}>
                    <header className={note ? "mb-5" : "mb-4"}>
                      <div className="flex items-baseline gap-3">
                        <h2 id={`catalog-${slug(g.category)}-h`} className="font-display text-[22px] font-medium tracking-[-0.015em] text-[var(--page-ink)] md:text-[26px]">
                          {g.category}
                        </h2>
                        <span className="text-[12.5px] tabular-nums text-[var(--page-ink-3)]">
                          {g.atLaunch === g.total ? `${g.total} at launch` : g.atLaunch ? `${g.total} widgets, ${g.atLaunch} at launch` : `${g.total} coming soon`}
                        </span>
                        <span className="h-px flex-1 self-center bg-[var(--page-line)]" aria-hidden />
                      </div>
                      {note && <p className="mt-1.5 max-w-[68ch] text-[14px] leading-[21px] text-[var(--page-ink-2)]">{note}</p>}
                    </header>
                    <LiveScope margin="50%">
                      <div className="wgrid">
                        {g.items.map((w) => (
                          <WallCard key={w.name} w={w} onOpen={onOpen} />
                        ))}
                      </div>
                    </LiveScope>
                  </section>
                );
              })}
            </div>

            {pending > 0 && (
              <div ref={more} className="mt-10 flex justify-center">
                <button type="button" onClick={() => setLimit((n) => n + BATCH)} className="btn-page-ghost flex h-10 items-center gap-1.5 rounded-[12px] px-4 text-[13.5px] font-semibold">
                  Show {Math.min(BATCH, pending)} more <ChevronDown16Regular aria-hidden />
                </button>
              </div>
            )}

            {shown.length > 0 && (
              <p className="mt-10 max-w-[72ch] text-[12px] leading-[18px] text-[var(--page-ink-3)]">
                Previews show sample numbers{anyBranded(shown) ? `. Service names and logos belong to their owners. ${NOT_AFFILIATED}` : "."} Weather data by{" "}
                <a href="https://open-meteo.com/" className="underline underline-offset-2 hover:text-[var(--page-ink)]">
                  Open-Meteo.com
                </a>
                .
              </p>
            )}
          </div>
        </div>
      </div>
      <WidgetDialog w={open} onClose={onClose} returnTo={returnTo} kind="drawer" asLink />
    </div>
  );
}

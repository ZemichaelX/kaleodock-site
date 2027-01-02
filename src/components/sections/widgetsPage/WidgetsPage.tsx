"use client";

import { count } from "@/lib/count";
import { slugOf } from "@/lib/countEvents";
import { ScrollRow } from "@/components/kit/ScrollRow";
import { KitApps16 } from "@/components/icons/kitset/KitApps16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitHourglass16 } from "@/components/icons/kitset/KitHourglass16";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitTable16 } from "@/components/icons/kitset/KitTable16";
import { HeroPicture } from "@/components/sections/wallpapers/HeroSceneWall";
import { subjectVars } from "@/lib/wallCrop";
import "@/components/sections/wallpapers/wallCrop.css";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { scrollToY } from "@/lib/smoothScroll";
import {
  CATALOG_CATEGORIES,
  CATALOG_LAUNCH,
  CATALOG_SOON,
  CATALOG_TOTAL,
  CATALOG_SIZES,
  countOf,
  GROUP_COUNT,
  searchWords,
  WIDGET_CATALOG,
  WIDGET_GROUPS,
  widgetMatches,
  type CatalogSize,
  type CatalogWidget,
  type WidgetCategory,
  type WidgetGroup,
} from "@/lib/widgetCatalog";
import { IN_THE_APP, LAUNCHED } from "@/lib/launch";
import { Desk, deskId } from "./Desk";
import { WidgetFace } from "./WidgetFace";
import { SAMPLE_LINE, WidgetSheet } from "./WidgetSheet";
import { RequestBand, RequestNoResults, WidgetRequestDialog } from "./WidgetRequest";
import { WIDGET_REQUEST_HASH } from "@/lib/widgetRequest";
import { SEL_GROUP } from "@/components/ui/Selected";
import { wallBlur, wallColor } from "@/lib/wallImages";

/** Round 25c: the cubes' box in each of Code's hero crops (wallCrop.ts), for the header's re-crop. */
const HERO_SUBJECT = subjectVars("code", ["hero390", "hero1440", "hero1920"]);
const HERO_PLACEHOLDER: CSSProperties = { background: `url("${wallBlur("code")}") center / cover no-repeat, ${wallColor("code")}` };

type Status = "all" | "launch" | "soon";
type Group = "All" | WidgetGroup;

/** The fixed nav's bottom edge plus a gap: the sticky bar and jumps stop here. */
const BAR_TOP = { desktop: 80, phone: 76 };

// The header's picture has its own sizes, drawn for its grid ("a a b" / "c d d"), not the catalogue's:
// the truth check moved Battery health to M and Weather to L in the catalogue, and the picture took
// those, so Battery health lay over Weather at 1280 to 1920 (KD Tester, #41). Faces only, no lines.
const HERO_WIDGETS = ([["Claude Code usage", "M"], ["GitHub PRs", "S"], ["Battery health", "S"], ["Weather", "M"]] as const).map(([n, size]) => ({ w: WIDGET_CATALOG.find((x) => x.name === n)!, size }));

/** A glass pill on the header's wallpaper (Site pill, Glass). */
function GlassPill({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="wpg-gpill t-label">
      {icon}
      {children}
    </span>
  );
}

/** The music Island over the header (now playing is one of the five Island states). */
function Island() {
  return (
    <div className="wpg-island" aria-label="Now playing: Low Tide Study, Mara Ilse" role="img">
      <span className="wpg-island-art" aria-hidden />
      <span className="flex min-w-0 flex-col">
        <span className="t-title truncate">Low Tide Study</span>
        <span className="t-caption truncate opacity-80">Mara Ilse</span>
      </span>
      <span className="wpg-island-wave" aria-hidden>
        {[6, 11, 8, 14, 9, 12, 6].map((h, i) => (
          <span key={i} style={{ height: h, animationDelay: `${i * 90}ms` }} />
        ))}
      </span>
    </div>
  );
}

/** A tab strip that scrolls inside its bar: the site's one scroller (ScrollRow), whole tabs, a fade and a chevron where more wait. */
function ScrollStrip({ children, active, label, className = "" }: { children: ReactNode; active: string | null; label: string; className?: string }) {
  return (
    <ScrollRow className={className} rowClassName="wpg-strip-scroll" rowProps={{ role: "list" }} label={label} items="categories" active={active}>
      {children}
    </ScrollRow>
  );
}

function Seg<T extends string>({ value, onChange, opts, label, className = "" }: { value: T; onChange: (v: T) => void; opts: [T, string, number?][]; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={`wpg-seg ${SEL_GROUP} ${className}`}>
      {opts.map(([k, l, n]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          tabIndex={value === k ? 0 : -1}
          data-k={k}
          onClick={() => onChange(k)}
          onKeyDown={(e) => {
            const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const next = opts[(opts.findIndex(([x]) => x === value) + d + opts.length) % opts.length][0];
            onChange(next);
            (e.currentTarget.parentElement?.querySelector(`[data-k="${next}"]`) as HTMLElement | null)?.focus();
          }}
          className="t-label font-semibold"
        >
          {l}
          {n !== undefined && <span className="wpg-seg-n t-caption tabular-nums">{n}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * /widgets (Figma, Widgets - 1440 and 390): "Every widget." on the Code glass
 * wallpaper, with the counts, search and the chip groups; a sticky bar with
 * the categories (they scroll inside the bar), launch status and size; then
 * one desk per category on its own wallpaper. Every count is read from the
 * catalogue.
 */
export function WidgetsPage() {
  const [query, setQuery] = useState("");
  const words = useMemo(() => searchWords(query), [query]);
  const [group, setGroup] = useState<Group>("All");
  const [status, setStatus] = useState<Status>("all");
  const [size, setSize] = useState<CatalogSize | "any">("any");
  const [active, setActive] = useState<WidgetCategory | null>(null);
  const [open, setOpen] = useState<{ w: CatalogWidget; size: CatalogSize } | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  // Request a widget (round 25): the band, the No results card, or #request-a-widget open it.
  const [request, setRequest] = useState<{ prefill: string } | null>(null);
  const requestFrom = useRef<HTMLElement | null>(null);

  // Overnight round (performance): the controls show a new choice at once; the desks follow
  // in a deferred render, which React splits and lets input interrupt (a filter click was a
  // 760 ms interaction at 4x CPU, the whole catalogue's desks re-laid in one task).
  const dGroup = useDeferredValue(group);
  const dWords = useDeferredValue(words);
  const dStatus = useDeferredValue(status);
  const dSize = useDeferredValue(size);
  // What the search and the group leave; status counts read this.
  const pool = useMemo(() => WIDGET_CATALOG.filter((w) => (dGroup === "All" || w.group === dGroup) && widgetMatches(w, dWords)), [dGroup, dWords]);
  const shown = useMemo(() => pool.filter((w) => dStatus === "all" || (dStatus === "launch" ? w.launch : !w.launch)), [pool, dStatus]);
  const counts = useMemo(() => countOf(pool), [pool]);
  const byCat = useMemo(() => {
    const m = new Map<WidgetCategory, CatalogWidget[]>();
    for (const c of CATALOG_CATEGORIES) {
      const list = shown.filter((w) => w.category === c);
      if (list.length) m.set(c, list);
    }
    return m;
  }, [shown]);
  const cats = useMemo(() => [...byCat.keys()], [byCat]);
  const filtered = dWords.length > 0 || dGroup !== "All" || dStatus !== "all";

  // Ctrl K (or Cmd K) focuses the search.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.focus();
        search.current?.select();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  // The category under the bar is the active tab.
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 140) + 24;
      let cur: WidgetCategory | null = null;
      for (const c of cats) {
        const el = document.getElementById(deskId(c));
        if (el && el.getBoundingClientRect().top <= line) cur = c;
      }
      setActive(cur ?? cats[0] ?? null);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [cats]);

  const jumpTo = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const barH = bar.current?.offsetHeight ?? 56;
    const phone = window.matchMedia("(max-width: 767px)").matches;
    scrollToY(el.getBoundingClientRect().top + window.scrollY - (phone ? BAR_TOP.phone : BAR_TOP.desktop) - barH - 16);
  }, []);
  const jumpCat = useCallback((c: WidgetCategory) => {
    count("Widget Category Opened", { category: slugOf(c, 40) });
    jumpTo(document.getElementById(deskId(c)));
  }, [jumpTo]);
  const toResults = useCallback(() => {
    const el = results.current;
    if (el && el.getBoundingClientRect().top < 0) jumpTo(el);
  }, [jumpTo]);

  const onOpen = useCallback((w: CatalogWidget, el: HTMLElement) => {
    returnTo.current = el;
    count("Widget Opened", { widget: slugOf(w.name) });
    // The detail opens at the size of the card that was clicked (a desk can show a widget at two sizes).
    setOpen({ w, size: (el.dataset.size as CatalogSize | undefined) ?? w.size });
  }, []);
  const onClose = useCallback(() => setOpen(null), []);
  // More like this: another widget's detail in place, at its catalogue size (focus still returns to the first card).
  const onSwitch = useCallback((w: CatalogWidget) => {
    count("Widget Opened", { widget: slugOf(w.name) });
    setOpen({ w, size: w.size });
  }, []);
  const onMore = useCallback(
    (w: CatalogWidget) => {
      if (!byCat.has(w.category)) {
        setQuery("");
        setGroup("All");
        setStatus("all");
      }
      returnTo.current = null;
      requestAnimationFrame(() => requestAnimationFrame(() => jumpCat(w.category)));
    },
    [byCat, jumpCat],
  );

  const openRequest = useCallback((el: HTMLElement | null, prefill = "") => {
    requestFrom.current = el;
    setRequest({ prefill });
  }, []);
  const closeRequest = useCallback(() => {
    setRequest(null);
    // Drop the hash, so the same link opens the form again.
    if (window.location.hash === `#${WIDGET_REQUEST_HASH}`) history.replaceState(history.state, "", window.location.pathname + window.location.search);
  }, []);
  // The deep link: /widgets#request-a-widget opens the form, on load and on a hash change.
  useEffect(() => {
    const read = () => {
      if (window.location.hash === `#${WIDGET_REQUEST_HASH}`) openRequest(null);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [openRequest]);

  const groupTabs: [Group, number][] = [["All", CATALOG_TOTAL], ...WIDGET_GROUPS.map((g) => [g, GROUP_COUNT[g]] as [Group, number])];
  const q = query.trim();
  const countLine = !filtered && dSize === "any" ? `All ${CATALOG_TOTAL} shown. More load as you scroll.` : `${shown.length} of ${CATALOG_TOTAL} shown${q ? `, matching “${q}”` : ""}. More load as you scroll.`;

  return (
    <div className="wpg">
      <header className="wpg-hero" data-tone="dark">
        {/* Round 17: Code's own wallpaper (Glass cubes), its hero crops, preloaded. Round 25c: cropped
            per viewport so the cubes sit clear of the copy, the widgets and the groups (wallCrop.css). */}
        {/* Until the wallpaper arrives, its own colour and blurred preview (as the home hero's layers),
            not the header's dark purple: on a slow line the top went from purple to blue. */}
        <div className="wcrop wpg-hero-wall absolute inset-0 -z-[2]" style={HERO_PLACEHOLDER} aria-hidden>
          <HeroPicture id="code" crop="hero" style={HERO_SUBJECT} className="wpg-hero-img wcrop-img" />
        </div>
        <span className="wpg-hero-shade" aria-hidden />
        <Island />
        <div className="wpg-hero-inner">
          <div className="wpg-hero-copy">
            <h1 className="wpg-h1">Every widget.</h1>
            <p className="wpg-lead">
              <span className="wpg-lead-wide">
                {CATALOG_TOTAL} widgets in {CATALOG_CATEGORIES.length} categories. Pin one to the dock or set it on the desktop in S, M or L. {CATALOG_LAUNCH} are {LAUNCHED ? "in the app" : "ready on day one"}, the rest follow in free
                updates.
              </span>
              <span className="wpg-lead-phone">
                {CATALOG_TOTAL} widgets in {CATALOG_CATEGORIES.length} categories, in S, M or L. {CATALOG_LAUNCH} are {LAUNCHED ? "in the app" : "ready on day one"}, the rest follow in free updates.
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5 md:gap-2">
              <GlassPill icon={<KitApps16 aria-hidden />}>{CATALOG_TOTAL} widgets</GlassPill>
              <span className="hidden md:contents">
                <GlassPill icon={<KitTable16 aria-hidden />}>{CATALOG_CATEGORIES.length} categories</GlassPill>
              </span>
              <GlassPill icon={<KitCheckCircle16 aria-hidden />}>{CATALOG_LAUNCH} {IN_THE_APP}</GlassPill>
              <GlassPill icon={<KitHourglass16 aria-hidden />}>{CATALOG_SOON} coming soon</GlassPill>
            </div>
            <label className="wpg-search">
              <KitSearch16 aria-hidden />
              <span className="sr-only">Search widgets</span>
              <input
                ref={search}
                type="search"
                value={query}
                onChange={(e) => {
                  const was = !query.trim();
                  setQuery(e.target.value);
                  if (was && e.target.value.trim()) requestAnimationFrame(toResults);
                }}
                placeholder="Search widgets: GitHub, Spotify, weather, timers"
                className="t-body"
                autoComplete="off"
                spellCheck={false}
              />
              <kbd className="t-label">Ctrl K</kbd>
            </label>
          </div>
          <div className="wpg-hero-widgets" aria-hidden>
            {HERO_WIDGETS.map(({ w, size }, i) => (
              <div key={w.name} className={`wpg-card is-static is-hero ${i > 0 ? "is-more" : ""}`} data-size={size} style={{ gridArea: ["a", "b", "c", "d"][i] } as CSSProperties}>
                <WidgetFace w={w} size={size} />
              </div>
            ))}
          </div>
          <div className="wpg-hero-foot">
            <ScrollRow className="wpg-groups-row" rowClassName={`wpg-groups ${SEL_GROUP}`} rowProps={{ role: "radiogroup" }} label="Widget groups" items="groups" active={group}>
              {groupTabs.map(([g, n]) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={group === g}
                  onClick={() => {
                    setGroup(g);
                    requestAnimationFrame(toResults);
                  }}
                  className="t-small font-medium"
                >
                  {g}
                  <span className="t-label tabular-nums">{n}</span>
                </button>
              ))}
            </ScrollRow>
            <p className="wpg-hint t-label">Scroll to browse, or jump to a category</p>
          </div>
        </div>
      </header>

      <div ref={bar} className="wpg-bar" data-tone="light">
        <ScrollStrip active={active} label="Jump to a category" className="wpg-cats">
          {cats.map((c) => (
            <button key={c} type="button" role="listitem" data-key={c} aria-current={active === c ? "true" : undefined} onClick={() => jumpCat(c)} className="t-small font-medium">
              {active === c && <span className="wpg-dot" aria-hidden />}
              {c}
            </button>
          ))}
        </ScrollStrip>
        <div className="wpg-bar-filters">
          <Seg<Status>
            label="Launch status"
            value={status}
            onChange={(s) => {
              setStatus(s);
              requestAnimationFrame(toResults);
            }}
            opts={[
              ["all", "All", counts.total],
              ["launch", LAUNCHED ? "In the app" : "At launch", counts.launch],
              ["soon", "Coming soon", counts.soon],
            ]}
            className="is-status"
          />
          <Seg<CatalogSize | "any">
            label="Show widgets at a size"
            value={size}
            onChange={setSize}
            opts={[["any", "Any size"], ...CATALOG_SIZES.map((s) => [s, s] as [CatalogSize, string])]}
            className="is-size"
          />
        </div>
      </div>

      <div ref={results} className="wpg-results">
        <p className="sr-only" aria-live="polite">
          {filtered ? (shown.length ? `${shown.length} widgets shown` : "No widgets match") : ""}
        </p>
        {shown.length === 0 && <RequestNoResults query={q} onOpen={(el) => openRequest(el, q)} />}
        {cats.map((c, i) => (
          <Desk key={c} category={c} items={byCat.get(c)!} size={dSize === "any" ? null : dSize} eager={i === 0} filtered={filtered} onOpen={onOpen} />
        ))}
        {shown.length > 0 && <RequestBand onOpen={(el) => openRequest(el)} />}
        <div className="wpg-foot t-caption">
          <span>{SAMPLE_LINE}</span>
          <span>{countLine}</span>
        </div>
      </div>
      <WidgetRequestDialog open={!!request} prefill={request?.prefill ?? ""} onClose={closeRequest} returnTo={requestFrom} />
      <WidgetSheet w={open?.w ?? null} size={open?.size} onClose={onClose} returnTo={returnTo} onMore={onMore} onSwitch={onSwitch} />
    </div>
  );
}


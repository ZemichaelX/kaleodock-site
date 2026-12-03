"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { wallpaperCss } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { GROUP_COUNT, CATALOG_TOTAL, WIDGET_GROUPS, type CatalogWidget } from "@/lib/widgetCatalog";
import { dealLanes, wallItems, type WallKey } from "./lanes";
import { Marquee } from "./marquee";
import { WallCard } from "./WallCard";
import { WidgetDialog } from "./WidgetDetail";

const CHIPS: { key: WallKey; count: number }[] = [{ key: "All", count: CATALOG_TOTAL }, ...WIDGET_GROUPS.map((g) => ({ key: g, count: GROUP_COUNT[g] }))];

type Open = (w: CatalogWidget, el: HTMLElement) => void;

/**
 * One copy of a row's widgets, on a two-cell dense grid. Extra copies (for
 * the loop) still open on a click, but are hidden from screen readers and
 * skipped by Tab: keyboard users go through the first copy once.
 */
const LaneCopy = memo(function LaneCopy({ items, onOpen, copy, firstRef }: { items: CatalogWidget[]; onOpen: Open; copy: number; firstRef?: (el: HTMLDivElement | null) => void }) {
  return (
    <div ref={firstRef} className="wwall-copy" data-copy={copy} aria-hidden={copy > 0 || undefined}>
      {items.map((w) => (
        <WallCard key={w.name} w={w} onOpen={onOpen} ghost={copy > 0} />
      ))}
    </div>
  );
});

function Lane({ items, index, ctl, onOpen, mounted, label }: { items: CatalogWidget[]; index: number; ctl: Marquee; onOpen: Open; mounted: boolean; label: string }) {
  const vp = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(1);
  useLayoutEffect(() => {
    if (!vp.current || !track.current) return;
    return ctl.add(index, vp.current, track.current, setCopies);
  }, [ctl, index]);
  const firstRef = useCallback((el: HTMLDivElement | null) => ctl.setFirst(index, el), [ctl, index]);
  return (
    <div ref={vp} className="wwall-lane" role="group" aria-label={label}>
      <div ref={track} className="wwall-track">
        {mounted && <LaneCopy items={items} onOpen={onOpen} copy={0} firstRef={firstRef} />}
        {mounted && Array.from({ length: copies - 1 }, (_, i) => <LaneCopy key={i + 1} items={items} onOpen={onOpen} copy={i + 1} />)}
      </div>
    </div>
  );
}

const idle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(fn, { timeout: 400 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(fn, 32);
  return () => window.clearTimeout(id);
};

/**
 * The home page's widget wall: chips, then up to three rows of real widget
 * previews at their real shapes, drifting slowly in alternating directions
 * over the Scene's wallpaper. Rows mount one at a time in idle time as the
 * section comes near, and a click opens the widget large.
 */
export function WidgetWall() {
  const { scene, reduced } = useScene();
  const [key, setKey] = useState<WallKey>("All");
  const [shown, setShown] = useState<WallKey>("All");
  const lanes = useMemo(() => dealLanes(wallItems(shown)), [shown]);
  const [near, setNear] = useState(false);
  const [stage, setStage] = useState(0);
  const [open, setOpen] = useState<CatalogWidget | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const wall = useRef<HTMLDivElement>(null);
  // One controller per motion setting; reduced motion gets a still one (no loop, no drag).
  const ctl = useMemo(() => new Marquee(reduced), [reduced]);
  useEffect(() => () => ctl.destroy(), [ctl]);

  // Start building when the wall is about a screen away. A second observer
  // without a margin backs it up: Chrome can skip a margin observer's update
  // after a long jump (an anchor link, a programmatic scroll).
  useEffect(() => {
    const el = wall.current;
    if (!el || near) return;
    const on = (entries: IntersectionObserverEntry[]) => entries.some((e) => e.isIntersecting) && setNear(true);
    const ahead = new IntersectionObserver(on, { rootMargin: "1000px 0px" });
    const here = new IntersectionObserver(on);
    ahead.observe(el);
    here.observe(el);
    return () => {
      ahead.disconnect();
      here.disconnect();
    };
  }, [near]);

  // Then one row per idle slot, so no single frame renders the whole wall.
  useEffect(() => {
    if (!near || stage >= lanes.length) return;
    return idle(() => setStage((s) => s + 1));
  }, [near, stage, lanes.length]);

  const fading = shown !== key || stage < lanes.length;

  // A chip fades the wall out, swaps the rows, and fades back in once they're built.
  const pick = (k: WallKey) => {
    if (k === key) return;
    setKey(k);
    window.setTimeout(
      () => {
        setStage(0);
        setShown(k);
      },
      reduced ? 0 : 160,
    );
  };

  const onOpen = useCallback<Open>((w, el) => {
    if (ctl.dragged()) return;
    // Focus comes back to the row's first copy of the widget (the loop's copies are out of the tab order).
    const copy = el.closest<HTMLElement>("[data-copy]");
    returnTo.current = copy && copy.dataset.copy !== "0" ? (copy.parentElement?.querySelector<HTMLElement>(`[data-copy="0"] [data-widget="${CSS.escape(w.name)}"]`) ?? el) : el;
    setOpen(w);
  }, [ctl]);
  const onClose = useCallback(() => setOpen(null), []);

  useEffect(() => {
    ctl.setPaused(!!open);
  }, [open, ctl]);

  return (
    <div className="wwall-block">
      <div role="group" aria-label="Filter the widgets" className="wwall-chips -mx-4 -mt-1 mb-4 flex gap-1.5 overflow-x-auto px-4 py-1 md:-mx-1 md:flex-wrap md:px-1">
        {CHIPS.map((c) => (
          <button key={c.key} type="button" aria-pressed={key === c.key} onClick={() => pick(c.key)} className="wwall-chip flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13.5px] font-medium">
            {c.key}
            <span className="wwall-chip-count tabular-nums text-[12px]">{c.count}</span>
          </button>
        ))}
      </div>
      <div
        ref={wall}
        className={`wwall ${reduced ? "is-still" : ""}`}
        data-fading={fading || undefined}
        style={{ "--wall-bg": wallpaperCss(scene) } as CSSProperties}
        aria-busy={fading || undefined}
      >
        <div className="wwall-rows" key={shown}>
          {lanes.map((items, i) => (
            <Lane key={i} items={items} index={i} ctl={ctl} onOpen={onOpen} mounted={near && stage > i} label={`Widgets, row ${i + 1} of ${lanes.length}`} />
          ))}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {shown === key && key !== "All" ? `Showing ${key} widgets` : ""}
      </p>
      <WidgetDialog w={open} onClose={onClose} returnTo={returnTo} kind="panel" />
    </div>
  );
}

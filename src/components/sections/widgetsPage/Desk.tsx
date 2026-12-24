"use client";

import { KitApps16 } from "@/components/icons/kitset/KitApps16";
import { memo, startTransition, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { categoryPill, CATALOG_CATEGORIES, FIGMA_CATEGORY_COUNT, CATEGORY_BLURB, WIDGET_CATALOG, type CatalogSize, type CatalogWidget, type WidgetCategory } from "@/lib/widgetCatalog";
import { CELL, COLUMNS, GAP, gridArea, gridHeight, packClosed, packDense, type Columns, type DeskLayout } from "./deskLayout";
import { DESK_PLAN, DESK_WALL, wallImage, wallThumbImage, type DeskCard } from "./desks";
import { WidgetTile } from "./WidgetFace";

export const deskId = (c: WidgetCategory) => `desk-${c.toLowerCase()}`;

const BY_NAME = new Map(WIDGET_CATALOG.map((w) => [w.name, w]));

/** Every desk plan names real widgets and keeps every widget of its category on the desk. */
for (const c of CATALOG_CATEGORIES) {
  const plan = DESK_PLAN[c];
  if (!plan) continue;
  for (const [k, list] of Object.entries(plan).filter(([, v]) => Array.isArray(v)) as [string, DeskCard[]][]) {
    for (const [n] of list) if (!BY_NAME.has(n)) throw new Error(`Desk plan ${c}.${k} names ${n}, which isn't in the catalogue`);
    for (const w of WIDGET_CATALOG) if (w.category === c && !list.some(([n]) => n === w.name)) throw new Error(`Desk plan ${c}.${k} leaves out ${w.name}`);
  }
}

/** How many widgets a desk mounts per frame while it fills (see Desk). */
const PER_FRAME = 4;

/** A card on a desk: a widget at a size. */
type Slot = { w: CatalogWidget; size: CatalogSize };
const slotKey = (s: Slot) => `${s.w.name}|${s.size}`;

/**
 * Each column count's cards and their places. With a filter on (search,
 * group, status or one size) a desk shows just its matching widgets in
 * catalogue order; otherwise it shows Figma's desk (desks.ts), extra cards
 * included.
 */
export function planDesk(category: WidgetCategory, items: CatalogWidget[], size: CatalogSize | null, plain: boolean) {
  const own: Slot[] = items.map((w) => ({ w, size: size ?? w.size }));
  const plan = plain ? undefined : DESK_PLAN[category];
  const resolve = (list: DeskCard[]) => list.map(([n, s]) => ({ w: BY_NAME.get(n)!, size: s }));
  const out = {} as Record<Columns, { slots: Slot[]; layout: DeskLayout }>;
  if (plain && !size) {
    // A filtered desk (search, group or status) closes like Figma's desks: at every column count
    // its cards are tiled without holes, each at its own size or its neighbour (S and M swap, L
    // can drop to M), in catalogue order as far as the tiling allows. A desk too small to close
    // (fewer cards than a row) packs in order and ends short.
    const cards = own.map((s) => ({ size: s.size, alt: (s.size === "S" ? "M" : s.size === "M" ? "S" : "M") as CatalogSize }));
    for (const c of COLUMNS) {
      const res = packClosed(cards, c);
      out[c] = { slots: own.map((s, i) => ({ w: s.w, size: res.sizes[i] ?? s.size })), layout: res.layout };
    }
    return out;
  }
  const six = plan?.six ? resolve(plan.six) : plan?.sixResize ? own.map((s) => ({ ...s, size: size ? s.size : (plan.sixResize![s.w.name] ?? s.size) })) : own;
  const two = plan?.two ? resolve(plan.two) : six;
  out[6] = { slots: six, layout: packDense(six, 6) };
  out[2] = { slots: two, layout: packDense(two, 2) };
  // The 4-column desk has no Figma frame: close it without holes where the cards allow.
  const seen = new Set<string>();
  const cards = six.map((s) => {
    const repeat = seen.has(s.w.name);
    seen.add(s.w.name);
    // A second size: the one the phone desk uses, or else S for M and M for S (every widget comes in all three).
    const alt = two.find((t) => t.w.name === s.w.name && t.size !== s.size)?.size ?? (s.size === "S" ? "M" : s.size === "M" ? "S" : undefined);
    return { size: s.size, alt: repeat || size ? undefined : alt, optional: !plain && (repeat || s.w.category !== category) };
  });
  const four = packClosed(cards, 4);
  out[4] = { slots: six.map((s, i) => ({ w: s.w, size: four.sizes[i] ?? s.size })), layout: four.layout };
  return out;
}

/**
 * The frosted glass behind every card, in one static layer: the desk's
 * wallpaper (its small thumbnail, blurred) masked to the cards' shapes. It
 * reads like each card blurs what is behind it, at no cost per frame while
 * the page scrolls (no backdrop-filter on hundreds of cards).
 */
function frostMask(slots: Slot[], l: DeskLayout) {
  const width = l.cols * CELL + (l.cols - 1) * GAP;
  const height = gridHeight(l);
  const rects = l.items
    .map((p, i) => {
      if (!p) return "";
      const x = p.col * (CELL + GAP);
      const y = p.row * (CELL + GAP);
      const w = p.w * CELL + (p.w - 1) * GAP;
      const h = p.h * CELL + (p.h - 1) * GAP;
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${slots[i].size === "S" ? 24 : 28}"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g fill="#000">${rects}</g></svg>`;
  return { url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, size: `${width}px ${height}px` };
}

/** The column count in use, from the same breakpoints as the CSS (null on the server and before hydration). */
function useColumns(): Columns | null {
  const [cols, setCols] = useState<Columns | null>(null);
  useEffect(() => {
    const qs = [
      ["(min-width: 1260px)", 6],
      ["(min-width: 860px)", 4],
    ] as const;
    const mqs = qs.map(([q]) => window.matchMedia(q));
    const read = () => setCols((qs.find((_, i) => mqs[i].matches)?.[1] ?? 2) as Columns);
    read();
    mqs.forEach((m) => m.addEventListener("change", read));
    return () => mqs.forEach((m) => m.removeEventListener("change", read));
  }, []);
  return cols;
}

/**
 * One category: its heading, count pill and line, then its desk on its own
 * wallpaper. The desk's height is known from the layout, so it takes its full
 * size at once; its widgets mount when it nears the screen ("More load as you
 * scroll"), and stay mounted after.
 */
export const Desk = memo(function Desk({
  category,
  items,
  size,
  eager,
  filtered,
  onOpen,
}: {
  category: WidgetCategory;
  items: CatalogWidget[];
  /** Show every card at this size (the size filter), or each at its own. */
  size: CatalogSize | null;
  eager: boolean;
  filtered: boolean;
  onOpen: (w: CatalogWidget, el: HTMLElement) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(eager);
  const cols = useColumns();
  const wall = DESK_WALL[category];
  const desks = useMemo(() => planDesk(category, items, size, filtered || size !== null), [category, items, size, filtered]);

  // One element per widget and size; each column count places it or hides it.
  const tiles = useMemo(() => {
    const map = new Map<string, { slot: Slot; vars: Record<string, string> }>();
    // Widest first, so the tab order follows the 1440 desk.
    for (const c of [...COLUMNS].reverse()) {
      const { slots, layout } = desks[c];
      slots.forEach((s, i) => {
        const p = layout.items[i];
        if (!p) return;
        const k = slotKey(s);
        if (!map.has(k)) map.set(k, { slot: s, vars: {} });
        map.get(k)!.vars[`--a${c}`] = gridArea(p);
      });
    }
    return [...map.entries()].map(([k, t]) => {
      for (const c of COLUMNS) if (!t.vars[`--a${c}`]) t.vars[`--d${c}`] = "none";
      return { k, ...t };
    });
  }, [desks]);

  useEffect(() => {
    if (near) return;
    const el = ref.current;
    if (!el) return;
    // Mount within 1200px below the screen, or anywhere above it (a fast jump past a desk still mounts it).
    // A transition: mounting a desk's dozen widgets is split into short tasks scrolling can interrupt (overnight round).
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && startTransition(() => setNear(true)), { rootMargin: "100000px 0px 1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  const vars = useMemo(() => {
    // Phone walk (24 Dec): a desk's wallpaper only once the desk is near the screen (or the first,
    // eager one). Set from the start, all 11 desks' pictures (about 900 KB) loaded before the first
    // scroll on a phone, up to 44 screens down. Until then the desk shows its own colour.
    const v: Record<string, string> = near || eager ? { "--wall": wallImage(wall.src), "--wall-thumb": wallThumbImage(wall.src) } : {};
    for (const c of COLUMNS) v[`--gh${c}`] = `${gridHeight(desks[c].layout)}px`;
    return v as CSSProperties;
  }, [desks, wall.src, near, eager]);

  const frost = useMemo(() => (near && cols ? frostMask(desks[cols].slots, desks[cols].layout) : null), [near, cols, desks]);

  // Overnight round (performance): a desk's widgets mount a few per frame, not all in one
  // (a dozen faces laid out at once was a 200 to 400 ms frame at 4x CPU while scrolling). The
  // desk mounts 1200 px before it reaches the screen, so the cards are all in before they show.
  // The first desk, and a desk that is already filled, show everything at once.
  const [count, setCount] = useState(eager ? Infinity : 0);
  useEffect(() => {
    if (!near || count >= tiles.length) return;
    const raf = requestAnimationFrame(() => startTransition(() => setCount((n) => n + PER_FRAME)));
    return () => cancelAnimationFrame(raf);
  }, [near, count, tiles.length]);

  const launch = items.filter((w) => w.launch).length;
  return (
    <section ref={ref} id={deskId(category)} className="wpg-section" aria-labelledby={`${deskId(category)}-h`} data-category={category} data-filled={near && count >= tiles.length ? "" : undefined}>
      <header className="wpg-section-head">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id={`${deskId(category)}-h`} className="t-h3 text-[var(--kd-ink-primary)]">
            {category}
          </h2>
          <span className="wpg-soft t-label">
            <KitApps16 aria-hidden />
            {categoryPill(!filtered && FIGMA_CATEGORY_COUNT[category] ? FIGMA_CATEGORY_COUNT[category] : { total: items.length, launch })}
          </span>
        </div>
        {!filtered && <p className="wpg-blurb">{CATEGORY_BLURB[category]}</p>}
      </header>
      <div className="wpg-desk" data-band="" data-tone={wall.dark ? "dark" : "light"} data-guard={wall.guard ? "" : undefined} style={vars}>
        {frost && <div className="wpg-frost" style={{ maskImage: frost.url, WebkitMaskImage: frost.url, maskSize: frost.size, WebkitMaskSize: frost.size } as CSSProperties} aria-hidden />}
        <div className="wpg-grid">
          {near && tiles.slice(0, count).map((t) => <WidgetTile key={t.k} w={t.slot.w} size={t.slot.size} area={t.vars as CSSProperties} onOpen={onOpen} />)}
        </div>
      </div>
    </section>
  );
});

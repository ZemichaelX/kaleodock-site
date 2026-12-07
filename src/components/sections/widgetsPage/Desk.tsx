"use client";

import { Apps16Regular } from "@fluentui/react-icons";
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { categoryPill, CATEGORY_BLURB, type CatalogSize, type CatalogWidget, type WidgetCategory } from "@/lib/widgetCatalog";
import { CELL, COLUMNS, deskBottom, gridArea, GUTTER, layoutDesk, ROW_GAP_PILL, type Columns, type DeskLayout } from "./deskLayout";
import { DESK_WALL, wallThumb, wallUrl } from "./desks";
import { WidgetTile } from "./WidgetFace";

export const deskId = (c: WidgetCategory) => `desk-${c.toLowerCase()}`;

/** Card height in a layout: S and M are one cell, L spans two cells and the gap between them. */
const cardH = (l: DeskLayout, i: number) => {
  const p = l.items[i];
  return p.h === 1 ? CELL : CELL * 2 + l.gaps[p.row];
};

/**
 * The frosted glass behind every card, in one static layer: the desk's
 * wallpaper (its small thumbnail, blurred) masked to the cards' and pills'
 * shapes. It reads like each card blurs what is behind it, at no cost per
 * frame while the page scrolls (no backdrop-filter on hundreds of cards).
 */
function frostMask(l: DeskLayout, items: { soon: boolean; size: CatalogSize }[]) {
  const tops: number[] = [];
  let y = 0;
  for (let r = 0; r < l.rows; r++) {
    tops.push(y);
    y += CELL + l.gaps[r];
  }
  const width = l.cols * CELL + (l.cols - 1) * GUTTER;
  const height = l.height + ROW_GAP_PILL;
  const rects = l.items
    .map((p, i) => {
      const x = p.col * (CELL + GUTTER);
      const w = p.w * CELL + (p.w - 1) * GUTTER;
      const h = cardH(l, i);
      const r = items[i].size === "S" ? 24 : 28;
      const pill = items[i].soon ? `<rect x="${x}" y="${tops[p.row] + h + 10}" width="118" height="30" rx="15"/>` : "";
      return `<rect x="${x}" y="${tops[p.row]}" width="${w}" height="${h}" rx="${r}"/>${pill}`;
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
      ["(min-width: 1760px)", 8],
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
  const shapes = useMemo(() => items.map((w) => ({ size: size ?? w.size, soon: !w.launch })), [items, size]);
  const layouts = useMemo(() => Object.fromEntries(COLUMNS.map((c) => [c, layoutDesk(shapes, c)])) as Record<Columns, DeskLayout>, [shapes]);

  useEffect(() => {
    if (near) return;
    const el = ref.current;
    if (!el) return;
    // Mount within 1200px below the screen, or anywhere above it (a fast jump past a desk still mounts it).
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100000px 0px 1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  const vars = useMemo(() => {
    const v: Record<string, string> = { "--wall": `url(${wallUrl(wall.src)})`, "--wall-thumb": `url(${wallThumb(wall.src)})` };
    for (const c of COLUMNS) {
      const l = layouts[c];
      v[`--rows-${c}`] = l.template;
      v[`--pb-${c}`] = `${deskBottom(l)}px`;
    }
    return v as CSSProperties;
  }, [layouts, wall.src]);

  const frost = useMemo(() => (near && cols ? frostMask(layouts[cols], shapes) : null), [near, cols, layouts, shapes]);

  const shown = items.length;
  const launch = items.filter((w) => w.launch).length;
  return (
    <section ref={ref} id={deskId(category)} className="wpg-section" aria-labelledby={`${deskId(category)}-h`} data-category={category}>
      <header className="wpg-section-head">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id={`${deskId(category)}-h`} className="t-h3 text-[var(--kd-ink-primary)]">
            {category}
          </h2>
          <span className="wpg-soft t-label">
            <Apps16Regular aria-hidden />
            {categoryPill({ total: shown, launch })}
          </span>
        </div>
        {!filtered && <p className="wpg-blurb">{CATEGORY_BLURB[category]}</p>}
      </header>
      <div className="wpg-desk" data-tone={wall.dark ? "dark" : "light"} style={vars}>
        {frost && <div className="wpg-frost" style={{ maskImage: frost.url, WebkitMaskImage: frost.url, maskSize: frost.size, WebkitMaskSize: frost.size } as CSSProperties} aria-hidden />}
        <div className="wpg-grid">
          {near &&
            items.map((w, i) => {
              const area: Record<string, string> = {};
              for (const c of COLUMNS) area[`--a${c}`] = gridArea(layouts[c].items[i]);
              return <WidgetTile key={w.name} w={w} size={size ?? w.size} area={area as CSSProperties} onOpen={onOpen} />;
            })}
        </div>
      </div>
    </section>
  );
});


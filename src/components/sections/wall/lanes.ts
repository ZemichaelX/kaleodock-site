import { SHAPE_AREA, WALL, WIDGET_CATALOG, type CatalogWidget, type WidgetGroup } from "@/lib/widgetCatalog";

export type WallKey = "All" | WidgetGroup;

/** At most this many cards per chip, so a busy group never builds a heavy wall. */
const CAP = 27;

/** The wall's widgets for a chip: the curated wall first, then the rest of the group, launch widgets before coming soon. */
export function wallItems(key: WallKey): CatalogWidget[] {
  if (key === "All") return WALL;
  const lead = WALL.filter((w) => w.group === key);
  const rest = WIDGET_CATALOG.filter((w) => w.group === key && !lead.includes(w));
  return [...lead, ...rest.filter((w) => w.launch), ...rest.filter((w) => !w.launch)].slice(0, CAP);
}

/**
 * Deals widgets into rows (each row two cells tall), keeping each row's
 * area about equal and even, so the rows' dense grids close without holes.
 * Small groups get fewer rows.
 */
export function dealLanes(items: CatalogWidget[]): CatalogWidget[][] {
  const total = items.reduce((a, w) => a + SHAPE_AREA[w.shape], 0);
  const n = total <= 12 ? 1 : total <= 30 ? 2 : 3;
  const lanes: CatalogWidget[][] = Array.from({ length: n }, () => []);
  const area = new Array<number>(n).fill(0);
  for (const w of items) {
    let i = 0;
    for (let j = 1; j < n; j++) if (area[j] < area[i]) i = j;
    lanes[i].push(w);
    area[i] += SHAPE_AREA[w.shape];
  }
  // Two rows with odd areas trade a small widget, so both close cleanly.
  const odd = () => area.map((a, i) => (a % 2 ? i : -1)).filter((i) => i >= 0);
  for (let o = odd(); o.length >= 2; o = odd()) {
    const [a, b] = area[o[0]] >= area[o[1]] ? [o[0], o[1]] : [o[1], o[0]];
    const k = lanes[a].findLastIndex((w) => w.shape === "s");
    if (k < 0) break;
    lanes[b].push(...lanes[a].splice(k, 1));
    area[a] -= 1;
    area[b] += 1;
  }
  return lanes;
}

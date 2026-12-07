import { SIZE_CELLS, type CatalogSize } from "@/lib/widgetCatalog";

/**
 * Lays a category's cards onto its desk (Figma round 15, Widgets 1440 and
 * 390): a grid of 164px cells with one 16px gap between cards in both
 * directions, S 1 x 1, M 2 x 1, L 2 x 2, and no holes.
 *
 * The 6-column desk (1260px and up, the Figma 1440 desk) and the 2-column
 * desk (phones, the Figma 390 desk) follow Figma's order card by card (see
 * desks.ts). The 4-column desk has no Figma frame: it is searched for a
 * placement that closes without holes, keeping the 6-column order as far as
 * it can, and falls back to packing in order.
 *
 * Every column count is laid out ahead of time, so the server renders the
 * right desk for every screen and nothing shifts on load.
 */

export const CELL = 164;
export const GAP = 16;

/** The column counts the page switches between (see the media queries in globals.css). */
export const COLUMNS = [2, 4, 6] as const;
export type Columns = (typeof COLUMNS)[number];

export type Shape = { size: CatalogSize };
export type Placed = { col: number; row: number; w: number; h: number };
export type DeskLayout = {
  cols: number;
  /** Per card, in input order: 0-based column and row and spans in cells, or null when the card sits out at this width. */
  items: (Placed | null)[];
  rows: number;
  /** Empty cells inside the desk's rectangle. */
  holes: number;
};

/** Packs cards in order, each at the first free spot from the top-left that fits (CSS grid's "dense"). */
export function packDense(shapes: Shape[], cols: number, use: boolean[] = shapes.map(() => true)): DeskLayout {
  const taken: boolean[][] = [];
  const free = (r: number, c: number) => !taken[r]?.[c];
  const items: (Placed | null)[] = [];
  shapes.forEach((it, i) => {
    if (!use[i]) {
      items.push(null);
      return;
    }
    const { c: w0, r: h } = SIZE_CELLS[it.size];
    const w = Math.min(w0, cols);
    let spot: { r: number; c: number } | null = null;
    for (let r = 0; !spot; r++) {
      for (let c = 0; c + w <= cols; c++) {
        let ok = true;
        for (let dr = 0; dr < h && ok; dr++) for (let dc = 0; dc < w && ok; dc++) ok = free(r + dr, c + dc);
        if (ok) {
          spot = { r, c };
          break;
        }
      }
    }
    for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) (taken[spot.r + dr] ??= [])[spot.c + dc] = true;
    items.push({ col: spot.c, row: spot.r, w, h });
  });
  const rows = taken.length;
  let holes = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!taken[r]?.[c]) holes++;
  return { cols, items, rows, holes };
}

/**
 * An exact tiling: fill the first empty cell (row by row) with the earliest
 * unused card that fits, backtracking when a cell can't be filled. Cards may
 * take one of their allowed sizes. Gives up after a budget of steps.
 */
function tile(options: CatalogSize[][], cols: number, budget = 20000): { placed: Placed[]; sizes: CatalogSize[] } | null {
  const n = options.length;
  const minArea = options.reduce((a, o) => a + Math.min(...o.map((s) => SIZE_CELLS[s].c * SIZE_CELLS[s].r)), 0);
  const maxArea = options.reduce((a, o) => a + Math.max(...o.map((s) => SIZE_CELLS[s].c * SIZE_CELLS[s].r)), 0);
  // Row counts nearest the cards' own sizes first, so as few cards as possible take their second size.
  const ownArea = options.reduce((a, o) => a + SIZE_CELLS[o[0]].c * SIZE_CELLS[o[0]].r, 0);
  const r0 = Math.ceil(ownArea / cols);
  const counts: number[] = [];
  for (let r = Math.ceil(minArea / cols); r * cols <= maxArea; r++) counts.push(r);
  counts.sort((a, b) => Math.abs(a - r0) - Math.abs(b - r0) || b - a);
  for (const rows of counts) {
    const grid: boolean[] = new Array(rows * cols).fill(false);
    const used = new Array<boolean>(n).fill(false);
    const placed: Placed[] = new Array(n);
    const sizes: CatalogSize[] = new Array(n);
    let steps = 0;
    const fits = (r: number, c: number, w: number, h: number) => {
      if (c + w > cols || r + h > rows) return false;
      for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) if (grid[(r + dr) * cols + c + dc]) return false;
      return true;
    };
    const set = (r: number, c: number, w: number, h: number, v: boolean) => {
      for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) grid[(r + dr) * cols + c + dc] = v;
    };
    const go = (left: number): boolean => {
      if (++steps > budget) return false;
      const k = grid.indexOf(false);
      if (k < 0) return left === 0;
      if (left === 0) return false;
      const r = Math.floor(k / cols);
      const c = k % cols;
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        for (const s of options[i]) {
          const w = Math.min(SIZE_CELLS[s].c, cols);
          const h = SIZE_CELLS[s].r;
          if (!fits(r, c, w, h)) continue;
          used[i] = true;
          set(r, c, w, h, true);
          placed[i] = { col: c, row: r, w, h };
          sizes[i] = s;
          if (go(left - 1)) return true;
          used[i] = false;
          set(r, c, w, h, false);
        }
      }
      return false;
    };
    if (go(n)) return { placed, sizes };
  }
  return null;
}

/**
 * The 4-column desk: an exact tiling of the cards (optional ones may sit out,
 * cards with a second size may take it), or the cards packed in order.
 * Returns each card's placement and the size it took.
 */
export function packClosed(cards: { size: CatalogSize; alt?: CatalogSize; optional?: boolean }[], cols: number): { layout: DeskLayout; sizes: (CatalogSize | null)[] } {
  const opt = cards.map((c, i) => (c.optional ? i : -1)).filter((i) => i >= 0);
  // Try keeping every optional card first, then dropping them one at a time, from the last.
  const tries: boolean[][] = [cards.map(() => true)];
  for (let k = 1; k <= opt.length; k++) {
    const keep = cards.map(() => true);
    for (const i of opt.slice(opt.length - k)) keep[i] = false;
    tries.push(keep);
  }
  for (const keep of tries) {
    const idx = cards.map((_, i) => i).filter((i) => keep[i]);
    const res = tile(idx.map((i) => [cards[i].size, ...(cards[i].alt ? [cards[i].alt] : [])] as CatalogSize[]), cols);
    if (!res) continue;
    const items: (Placed | null)[] = cards.map(() => null);
    const sizes: (CatalogSize | null)[] = cards.map(() => null);
    idx.forEach((i, j) => {
      items[i] = res.placed[j];
      sizes[i] = res.sizes[j];
    });
    const rows = Math.max(...res.placed.map((p) => p.row + p.h));
    return { layout: { cols, items, rows, holes: 0 }, sizes };
  }
  const layout = packDense(cards, cols);
  return { layout, sizes: cards.map((c) => c.size) };
}

/** Height of the cards' area. */
export const gridHeight = (l: DeskLayout) => l.rows * CELL + Math.max(0, l.rows - 1) * GAP;

/** Grid placement for one card (1-based lines). */
export function gridArea(p: Placed) {
  return `${p.row + 1} / ${p.col + 1} / span ${p.h} / span ${p.w}`;
}

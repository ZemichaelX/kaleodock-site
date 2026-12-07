import { SIZE_CELLS, type CatalogSize } from "@/lib/widgetCatalog";

/**
 * Lays a category's widgets onto its desk (Figma, Widgets page): a grid of
 * 164px cells with 16px gutters, S 1 x 1, M 2 x 1, L 2 x 2, packed in
 * catalogue order and back-filling holes (CSS grid's "dense"). Done here, not
 * by the browser, so each row's gap can follow what sits under it: 48px
 * between rows, 64px under a row whose cards carry a "Coming soon" pill (the
 * pill is 10px under its card and 30px tall, and keeps 24px before the next
 * card). An L card spans two rows and the gap between them, as in Figma.
 *
 * Every column count the page uses is laid out ahead of time, so the server
 * renders the right desk for every screen and nothing shifts on load.
 */

export const CELL = 164;
export const GUTTER = 16;
export const ROW_GAP = 48;
/** 10px to the pill, 30px of pill, 24px clear before the next card. */
export const ROW_GAP_PILL = 64;
export const DESK_TOP = 48;
export const DESK_BOTTOM = 48;
/** What a pill under the last row adds to the desk's bottom padding. */
export const PILL_ROOM = 40;

/** The column counts the page switches between (see the media queries in globals.css). */
export const COLUMNS = [2, 4, 6, 8] as const;
export type Columns = (typeof COLUMNS)[number];

export type Placed = { col: number; row: number; w: number; h: number };
export type DeskLayout = {
  cols: number;
  /** Per item, in input order: 0-based column and row, spans in cells. */
  items: Placed[];
  rows: number;
  /** The gap under each row (the last one is the desk's bottom padding beyond DESK_BOTTOM). */
  gaps: number[];
  /** grid-template-rows: card rows and gap tracks alternate. */
  template: string;
  /** Height of the grid area, without the desk's padding. */
  height: number;
};

export function layoutDesk(items: { size: CatalogSize; soon: boolean }[], cols: number): DeskLayout {
  const taken: boolean[][] = [];
  const free = (r: number, c: number) => !taken[r]?.[c];
  const take = (r: number, c: number) => {
    (taken[r] ??= [])[c] = true;
  };
  const placed: Placed[] = [];
  for (const it of items) {
    const { c: w0, r: h } = SIZE_CELLS[it.size];
    const w = Math.min(w0, cols);
    let spot: { r: number; c: number } | null = null;
    // Dense: the first free spot from the top-left that fits.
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
    for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) take(spot.r + dr, spot.c + dc);
    placed.push({ col: spot.c, row: spot.r, w, h });
  }
  const rows = taken.length;
  const gaps = Array.from({ length: rows }, () => ROW_GAP);
  placed.forEach((p, i) => {
    if (items[i].soon) gaps[p.row + p.h - 1] = ROW_GAP_PILL;
  });
  const last = rows - 1;
  const tracks: string[] = [];
  let height = 0;
  for (let r = 0; r < rows; r++) {
    tracks.push(`${CELL}px`);
    height += CELL;
    if (r < last) {
      tracks.push(`${gaps[r]}px`);
      height += gaps[r];
    }
  }
  return { cols, items: placed, rows, gaps, template: tracks.join(" "), height };
}

/** The bottom padding a desk needs: room for a pill under its last row. */
export const deskBottom = (l: DeskLayout) => DESK_BOTTOM + (l.gaps[l.rows - 1] === ROW_GAP_PILL ? PILL_ROOM : 0);

/** Grid placement for one item (1-based lines; a card row r is track 2r + 1, and an L spans card, gap, card). */
export function gridArea(p: Placed) {
  return `${p.row * 2 + 1} / ${p.col + 1} / span ${p.h * 2 - 1} / span ${p.w}`;
}

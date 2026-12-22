"use client";

import { KitChevronLeft16 } from "@/components/icons/kitset/KitChevronLeft16";
import { KitChevronRight16 } from "@/components/icons/kitset/KitChevronRight16";
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import "./scrollRow.css";

/**
 * Round 25 (owner): every horizontal scroller on the site, one behaviour.
 *
 * - Whole items only. At rest, an item the row's edge (or the chevron there) would cut is
 *   hidden (opacity 0), so the row ends on the last whole item. The row snaps to item starts.
 * - A soft fade at an edge that has more (a mask, so it works on glass, wallpaper and page
 *   alike) that starts just inside the last whole item, and a round chevron button there: a
 *   real button (Tab, Enter, Space) with an aria-label, that brings the next hidden item in.
 * - Focus moving into the row (Tab, arrow keys inside a tablist) brings the focused item
 *   whole into view, and so does the active item (`active` changes): inside the row only,
 *   never the page.
 * - No layout reads per frame: the item boxes are read on scroll (once a frame at most)
 *   and on resize, and the hidden flag is written straight on the item (data-srow-cut), so
 *   scrolling never renders React.
 *
 * The children are the items (the row's direct children). `className` styles the wrapper,
 * `rowClassName` the scrolling row (its flex, gap and padding).
 */
type Props = {
  children: ReactNode;
  /** The row's accessible name (only where the row has a role, or is a ul or nav). */
  label?: string;
  /** What the chevrons say: "Show more <items>" and "Show earlier <items>". */
  items?: string;
  className?: string;
  rowClassName?: string;
  /** The row's element: a list (ul) or a div (a tablist, a radiogroup). */
  as?: "div" | "ul" | "nav";
  /** Props for the row element (role, aria-label, ref target...). */
  rowProps?: HTMLAttributes<HTMLElement> & { [k: `data-${string}`]: unknown };
  /** Changes when the active item changes: it is scrolled whole into view. */
  active?: unknown;
  style?: CSSProperties;
};

/** The chevron's room at an edge that has more: items reaching into it are hidden. */
const CHEVRON_ROOM = 36;
/** How far the fade reaches into the last whole item. */
const FADE_INTO = 20;
const ACTIVE = '[aria-current="true"], [aria-current="page"], [aria-selected="true"], [aria-checked="true"], [aria-pressed="true"], [data-active]';

type Edges = { start: boolean; end: boolean; raf: number; first: boolean; fs?: string; fe?: string };

/** Reads the row and writes the edges' flags (on the wrapper) and each item's "cut" flag. */
function read(el: HTMLElement, w: HTMLElement, s: Edges) {
  const max = el.scrollWidth - el.clientWidth;
  const start = el.scrollLeft > 1;
  const end = max > 1 && el.scrollLeft < max - 1;
  if (s.start !== start) w.toggleAttribute("data-more-start", start);
  if (s.end !== end) w.toggleAttribute("data-more-end", end);
  s.start = start;
  s.end = end;
  const box = el.getBoundingClientRect();
  const lo = box.left + (start ? CHEVRON_ROOM : 0) - 0.5;
  const hi = box.right - (end ? CHEVRON_ROOM : 0) + 0.5;
  let first = Infinity;
  let last = -Infinity;
  for (const c of Array.from(el.children) as HTMLElement[]) {
    const r = c.getBoundingClientRect();
    if (r.width === 0) continue;
    const cut = r.left < lo || r.right > hi;
    if (c.hasAttribute("data-srow-cut") !== cut) c.toggleAttribute("data-srow-cut", cut);
    if (!cut) {
      first = Math.min(first, r.left);
      last = Math.max(last, r.right);
    }
  }
  // The fade runs from a little inside the last whole item (its last FADE_INTO px) to the edge,
  // so the row visibly goes on even when the room past that item is empty.
  const fs = start && first < Infinity ? `${Math.round(Math.min(Math.max(first - box.left + FADE_INTO, 44), box.width / 2))}px` : "0px";
  const fe = end && last > -Infinity ? `${Math.round(Math.min(Math.max(box.right - last + FADE_INTO, 44), box.width / 2))}px` : "0px";
  if (s.fs !== fs) w.style.setProperty("--srow-fs", (s.fs = fs));
  if (s.fe !== fe) w.style.setProperty("--srow-fe", (s.fe = fe));
}

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scrolls the row so an item sits whole inside the room the chevrons leave. */
function reveal(el: HTMLElement, item: HTMLElement, smooth: boolean) {
  const box = el.getBoundingClientRect();
  const r = item.getBoundingClientRect();
  const left = r.left - box.left;
  const right = r.right - box.left;
  const max = el.scrollWidth - el.clientWidth;
  let by = 0;
  // Past the start chevron's room (or right to the start), or before the end one's (or to the end).
  if (left < CHEVRON_ROOM) by = Math.max(left - CHEVRON_ROOM, -el.scrollLeft);
  else if (right > el.clientWidth - CHEVRON_ROOM) by = Math.min(right - (el.clientWidth - CHEVRON_ROOM), max - el.scrollLeft);
  if (Math.abs(by) < 1) return;
  el.scrollBy({ left: by, behavior: smooth && !reduceMotion() ? "smooth" : "auto" });
}

/** The chevrons: the next item the edge cuts comes whole into view. */
function step(el: HTMLElement, w: HTMLElement, s: Edges, dir: 1 | -1) {
  read(el, w, s);
  const kids = (Array.from(el.children) as HTMLElement[]).filter((c) => c.getBoundingClientRect().width > 0);
  const box = el.getBoundingClientRect();
  const behavior = reduceMotion() ? "auto" : "smooth";
  if (dir > 0) {
    // The first item the end cuts goes to the front, just past the start chevron's room.
    const next = kids.find((c) => c.hasAttribute("data-srow-cut") && c.getBoundingClientRect().right > box.left + box.width / 2);
    const by = next ? next.getBoundingClientRect().left - box.left - CHEVRON_ROOM : el.clientWidth * 0.7;
    el.scrollBy({ left: Math.max(by, 1), behavior });
  } else {
    // The last item the start cuts goes to the end, just before the end chevron's room.
    const prev = [...kids].reverse().find((c) => c.hasAttribute("data-srow-cut") && c.getBoundingClientRect().left < box.left + box.width / 2);
    const by = prev ? prev.getBoundingClientRect().right - box.right + CHEVRON_ROOM : -el.clientWidth * 0.7;
    el.scrollBy({ left: Math.min(by, -1), behavior });
  }
}

export function ScrollRow({ children, label, items = "items", className = "", rowClassName = "", as = "div", rowProps, active, style }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLElement>(null);
  const id = useId();
  const edges = useRef<Edges>({ start: false, end: false, raf: 0, first: true });

  useLayoutEffect(() => {
    const el = row.current;
    const w = wrap.current;
    if (!el || !w) return;
    const s = edges.current;
    read(el, w, s);
    const onScroll = () => {
      if (s.raf) return;
      s.raf = requestAnimationFrame(() => {
        s.raf = 0;
        read(el, w, s);
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => read(el, w, s));
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    // Items that come and go (a filter, a late font) are observed too.
    const mo = new MutationObserver(() => {
      for (const c of Array.from(el.children)) ro.observe(c);
      read(el, w, s);
    });
    mo.observe(el, { childList: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(s.raf);
    };
  }, []);

  // The active item, whole, in view (instantly the first time).
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const item = (Array.from(el.children) as HTMLElement[]).find((c) => c.matches(ACTIVE) || c.querySelector(ACTIVE));
    if (item) reveal(el, item, !edges.current.first);
    edges.current.first = false;
  }, [active]);

  const go = (dir: 1 | -1) => {
    if (row.current && wrap.current) step(row.current, wrap.current, edges.current, dir);
  };

  const Row = as as "div";
  return (
    <div ref={wrap} className={`srow ${className}`} style={style}>
      <Row
        {...(rowProps as HTMLAttributes<HTMLDivElement>)}
        id={id}
        ref={row as React.RefObject<HTMLDivElement>}
        // A name only where the row has a role (a list, a tablist, a radiogroup): never on a bare div.
        aria-label={rowProps?.["aria-label"] ?? (rowProps?.role || as !== "div" ? label : undefined)}
        className={`srow-row ${rowClassName}`}
        onFocus={(e) => {
          rowProps?.onFocus?.(e as never);
          const el = row.current;
          const t = e.target as HTMLElement;
          const item = el && (Array.from(el.children) as HTMLElement[]).find((c) => c === t || c.contains(t));
          if (el && item && t.matches(":focus-visible")) {
            reveal(el, item, true);
            // Overnight round (accessibility): re-read at once, so the item that took focus isn't
            // left flagged as cut (hidden) until the next frame.
            if (wrap.current) read(el, wrap.current, edges.current);
          }
        }}
      >
        {children}
      </Row>
      <button type="button" className="srow-chev is-prev" aria-controls={id} aria-label={`Show earlier ${items}`} onClick={() => go(-1)}>
        <KitChevronLeft16 aria-hidden />
      </button>
      <button type="button" className="srow-chev is-next" aria-controls={id} aria-label={`Show more ${items}`} onClick={() => go(1)}>
        <KitChevronRight16 aria-hidden />
      </button>
    </div>
  );
}

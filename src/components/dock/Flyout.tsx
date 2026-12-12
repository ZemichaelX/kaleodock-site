"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useContext, useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { measureSoon } from "@/lib/heroLegibility";
import { useEditingLate } from "@/lib/editMode";
import type { Edge } from "@/lib/dockSetup";
import { DOCK_TOP, POPOVER_GAP } from "@/lib/trayHeight";
import { DockPicture, flyouts, onBeforeOpen, useFlyoutOpen } from "./store";

/**
 * Round 16: the dock's flyouts (Figma "Dock - taskbar parts"). One opens at a
 * time (store.ts). Each is a Glass Clear panel with a raised frost, placed 12px
 * clear of the dock's edge on the side away from the screen edge (above a bottom
 * dock, below a top one, beside a side one), lined up with its button and kept
 * inside the hero desktop. It is rendered into the dock's layer, so it scales
 * and scrolls with the framed desktop.
 *
 * Keyboard: the button opens it with Enter or Space (focus moves in), arrow keys
 * move between its items, Home and End jump, Esc closes it and gives focus back
 * to the button. A press outside closes it. Edit mode closes it.
 * Motion: opacity and a short rise toward the screen (160 ms, cubic-bezier(.2,.8,.2,1));
 * reduced motion: opacity only.
 */

let openedByKey = false;

/** A button's click: toggles its flyout; a keyboard click (detail 0) moves focus into it. */
export function toggleFlyout(id: string, e: { detail: number }) {
  openedByKey = e.detail === 0;
  flyouts.toggle(id);
}
export function openFlyout(id: string, byKey = false) {
  openedByKey = byKey;
  flyouts.open(id);
}

type Place = { style: CSSProperties; from: { x?: number; y?: number }; tone?: string; maxH: number };

const GAP = POPOVER_GAP;

/** Each flyout's button and side (registered by the flyout), and where it was placed when it last opened. */
type Align = "start" | "center" | "end" | "dock-end";
type Config = { anchor: RefObject<HTMLElement | null>; edge: Edge; align: Align; gap: number };
const configs = new Map<string, Config>();
const placements = new Map<string, { at: Place | null; host: HTMLElement | null; byKey: boolean }>();
/** Opened from the keyboard: focus moves in (once). */
function takeByKey(id: string) {
  const p = placements.get(id);
  if (!p?.byKey) return false;
  p.byKey = false;
  return true;
}
onBeforeOpen((id) => {
  const c = configs.get(id);
  const el = c?.anchor.current;
  const byKey = openedByKey;
  openedByKey = false;
  if (!c || !el) {
    placements.delete(id);
    return;
  }
  placements.set(id, { at: place(el, c.edge, c.align, c.gap), host: el.closest<HTMLElement>(".dock-layer"), byKey });
});

/** Where the panel goes, read once when it opens (layout px of the dock's layer). */
function place(anchor: HTMLElement, edge: Edge, align: Align, gap: number): Place | null {
  const layer = anchor.closest<HTMLElement>(".dock-layer");
  const bar = anchor.closest<HTMLElement>(".kdock");
  if (!layer || !bar) return null;
  const L = layer.getBoundingClientRect();
  const B = bar.getBoundingClientRect();
  const A = anchor.getBoundingClientRect();
  const k = L.width / (layer.offsetWidth || 1) || 1;
  const W = layer.offsetWidth;
  const H = layer.offsetHeight;
  const x = (v: number) => (v - L.left) / k;
  const y = (v: number) => (v - L.top) / k;
  // Round 25 (docs/tone.md): the flyout is its own surface in the dock's tone (the dock's nearest data-tone).
  const tone = bar.closest<HTMLElement>("[data-tone]")?.dataset.tone;
  if (edge === "bottom" || edge === "top") {
    const style: CSSProperties = { maxWidth: W - 24 };
    let maxH: number;
    // Clear of the site's top nav (DOCK_TOP), and of the desktop's bottom edge.
    if (edge === "bottom") {
      style.bottom = H - y(B.top) + gap;
      maxH = y(B.top) - gap - DOCK_TOP;
    } else {
      style.top = y(B.bottom) + gap;
      maxH = H - (y(B.bottom) + gap) - 12;
    }
    // dock-end: right edges lined up with the dock's own end (the bell's list, the Control Center).
    if (align === "dock-end") style.right = Math.max(12, W - x(B.right));
    else if (align === "end") style.right = Math.max(12, W - x(A.right));
    else if (align === "start") style.left = Math.max(12, x(A.left));
    else style.left = x(A.left + A.width / 2);
    return { style: { ...style, ["--fly-center" as string]: align === "center" ? "1" : "0" }, from: { y: edge === "bottom" ? 8 : -8 }, tone, maxH };
  }
  const bottom = Math.max(12, H - y(A.bottom) - 8);
  const style: CSSProperties = { bottom };
  if (edge === "left") style.left = x(B.right) + gap;
  else style.right = W - x(B.left) + gap;
  return { style, from: { x: edge === "left" ? -8 : 8 }, tone, maxH: H - bottom - DOCK_TOP };
}

type FlyoutProps = {
  id: string;
  anchor: RefObject<HTMLElement | null>;
  edge: Edge;
  align?: Align;
  gap?: number;
  label: string;
  role?: "dialog" | "menu";
  className?: string;
  width?: number;
  children: ReactNode;
  reduced: boolean;
};

/** Round 24b (C): a dock drawn as a picture (store.ts, DockPicture) mounts no flyout, so each id keeps one anchor: the hero's. */
export function Flyout(props: FlyoutProps) {
  return useContext(DockPicture) ? null : <LiveFlyout {...props} />;
}

function LiveFlyout({ id, anchor, edge, align = "end", gap = GAP, label, role = "dialog", className = "", width, children, reduced }: FlyoutProps) {
  const open = useFlyoutOpen(id);
  const editing = useEditingLate();
  const panel = useRef<HTMLDivElement>(null);
  // Placed against the button in the click that opens it (one layout read; store.ts calls place first).
  useEffect(() => {
    configs.set(id, { anchor, edge, align, gap });
    return () => {
      configs.delete(id);
    };
  }, [id, anchor, edge, align, gap]);
  // The last placement stays after a close, so the panel can animate out where it was.
  const placed = placements.get(id);
  const at = open ? (placed?.at ?? null) : null;
  const host = placed?.host ?? null;

  // Edit mode takes the dock over.
  useEffect(() => {
    if (editing) flyouts.close(id);
  }, [editing, id]);

  // Kept inside the desktop: centred panels and long ones shift in (one read, once placed).
  useLayoutEffect(() => {
    const p = panel.current;
    if (!open || !at || !p || !host) return;
    // Layout sizes only (the panel is still scaling in): where its left edge lands, in the layer.
    const W = host.offsetWidth;
    const w = p.offsetWidth;
    const st = at.style as Record<string, number | string | undefined>;
    const center = st["--fly-center"] === "1";
    const left = typeof st.left === "number" ? st.left - (center ? w / 2 : 0) : typeof st.right === "number" ? W - st.right - w : null;
    if (left !== null) {
      const dx = left < 12 ? 12 - left : left + w > W - 12 ? W - 12 - (left + w) : 0;
      if (dx) p.parentElement!.style.marginLeft = `${dx}px`;
    }
    measureSoon();
    if (takeByKey(id)) {
      const first = p.querySelector<HTMLElement>("[data-fly-first]") ?? items(p)[0];
      first?.focus({ preventScroll: true });
    }
  }, [open, at, host, id]);

  // A press anywhere else closes it; so does Esc with focus still on its button. Listened for only while open.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || anchor.current?.contains(t)) return;
      flyouts.close(id);
    };
    const onEsc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || panel.current?.contains(e.target as Node)) return;
      e.preventDefault();
      flyouts.close(id);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open, id, anchor]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      flyouts.close(id);
      const a = anchor.current;
      (a?.matches("button, [tabindex]") ? a : a?.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
      return;
    }
    const p = panel.current;
    if (!p) return;
    const list = items(p);
    const i = list.indexOf(document.activeElement as HTMLElement);
    const gridEl = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-grid]");
    const grid = gridEl ? Number(gridEl.dataset.grid) : 1;
    let to = -1;
    if (e.key === "ArrowDown") to = i < 0 ? 0 : Math.min(list.length - 1, i + grid);
    else if (e.key === "ArrowUp") to = i < 0 ? list.length - 1 : Math.max(0, i - grid);
    else if (e.key === "ArrowRight" && grid > 1) to = Math.min(list.length - 1, i + 1);
    else if (e.key === "ArrowLeft" && grid > 1) to = Math.max(0, i - 1);
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = list.length - 1;
    // Sliders keep their own arrows.
    if (to < 0 || (document.activeElement as HTMLElement | null)?.getAttribute("role") === "slider") {
      e.stopPropagation();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    list[to]?.focus({ preventScroll: true });
  };

  const center = at?.style && (at.style as Record<string, string>)["--fly-center"] === "1";
  const node = (
    <AnimatePresence>
      {open && at && !editing && (
        <div key={id} className="td-fly-pos pointer-events-none absolute z-40" style={{ ...at.style, width }}>
          <motion.div
            ref={panel}
            key={id}
            id={`fly-${id}`}
            role={role}
            aria-label={label}
            data-tone={at.tone}
            onKeyDown={onKey}
            data-lenis-prevent
            className={`td-pop gc-surface gc-raised pointer-events-auto relative ${className}`}
            style={{ x: center ? "-50%" : 0, width, maxHeight: at.maxH, overflowY: "auto" }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, ...at.from, scale: 0.98 }}
            animate={{ opacity: 1, x: center ? "-50%" : 0, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, ...at.from, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }}
            transition={reduced ? { duration: 0.12 } : { duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  return host ? createPortal(node, host) : null;
}

/** The focusable items of a flyout, in order. */
function items(p: HTMLElement) {
  return [...p.querySelectorAll<HTMLElement>("button:not([disabled]):not([tabindex='-1']), [role=menuitem], [role=menuitemradio], [role=slider], a[href], [data-fly-item]")].filter(
    (el, i, a) => a.indexOf(el) === i,
  );
}

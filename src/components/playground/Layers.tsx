"use client";

import { KitMinus12 } from "@/components/icons/kitset/KitMinus12";
import { AnimatePresence, motion, useTransform } from "framer-motion";
import { useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AppIcon } from "@/components/icons";
import { SIZE_PX, WIDGET_NAMES, WidgetCard, WidgetTile } from "@/components/widgets/Widgets";
import { dock, layoutOf, snap, useSetup, type Overlay, type OverlaySize } from "@/lib/dockSetup";
import { beginDrag, edit, pointer, useEdit, zones, type DragState, useEditingLate, useDrag } from "@/lib/editMode";
import type { SceneId } from "@/lib/scenes";
import { useScene, useSceneFlags } from "@/lib/state";
import { useHeroPick } from "@/lib/customWallpaper";
import { toneForInk, writeTones } from "@/lib/tone";
import { liftFor, wallLumaAt } from "@/lib/wallLuma";
import { applyDrop, NEW_GRAB } from "./drop";

const SIZES: OverlaySize[] = ["S", "M", "L"];
/** Keep desktop widgets clear of the dock at the bottom. */
const BOTTOM_ROOM = 96;

/* ---------- Widgets on the desktop ---------- */

/** A band at the top of the work area the widgets keep clear of (the open Island card). */
export type Avoid = { x0: number; x1: number; bottom: number } | null;

const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};
const viewportKey = () => `${window.innerWidth}x${window.innerHeight}`;

/**
 * The ink for a widget at a place on the hero desktop (round 12): from the
 * wallpaper behind that place, not the Scene's one ink. Desktop's and Chill's
 * wallpapers are light above and dark below; a widget over the dark hills takes
 * dark glass and light text, one over the sky light glass and dark text. A picked
 * wallpaper uses its measured tones (behind the Island above, behind the dock below).
 */
function useWidgetInk(sceneId: SceneId, x: number, y: number, w: number, h: number): { ink: "dark" | "light"; lift: CSSProperties } {
  const vp = useSyncExternalStore(subscribeResize, viewportKey, () => "1440x900");
  const pick = useHeroPick(sceneId);
  const [vw, vh] = vp.split("x").map(Number);
  if (pick) {
    const top = y + h / 2 < vh / 2;
    const tone = (top ? pick.topTone : undefined) ?? pick.tone;
    const veil = (top ? pick.topVeil : undefined) ?? pick.veil;
    // A calm, light picture needs no lift; a busy one more (the veil levels measured with it).
    const luma = tone === "dark" ? (veil === "far" ? 4 : 10) : veil === "far" ? 65 : veil === "mid" ? 50 : 35;
    return { ink: tone === "dark" ? "light" : "dark", lift: liftFor(luma) as CSSProperties };
  }
  const luma = wallLumaAt(sceneId, x / vw, y / vh, (x + w) / vw, (y + h) / vh);
  // Under 20% luminance, light text on dark glass reads best; above it, dark text on light glass.
  return { ink: luma < 20 ? "light" : "dark", lift: liftFor(luma) as CSSProperties };
}

function OverlayWidget({ o, editing, hidden, sceneId, avoid }: { o: Overlay; editing: boolean; hidden: boolean; sceneId: SceneId; avoid: Avoid }) {
  const ref = useRef<HTMLDivElement>(null);
  const { w, h } = SIZE_PX[o.size];
  const name = WIDGET_NAMES[o.id];
  // Slide down below the Island card when it opens over the widget.
  const minTop = avoid && o.x < avoid.x1 && o.x + w > avoid.x0 ? avoid.bottom : 8;
  // Where it really sits (as the CSS below clamps it), for the ink of the wallpaper behind it.
  const { ink, lift } = useWidgetInk(sceneId, o.x, Math.max(minTop, o.y), w, h);
  // Solid is a dark panel with light text whatever is behind it: the Scene's ink stays.
  const { style } = useSceneFlags();
  // Round 25 (docs/tone.md): the wallpaper patch's tone, through the one writer (ink from tone.css).
  useLayoutEffect(() => {
    if (ref.current) writeTones({ items: [[ref.current, style === "solid" ? null : { tone: toneForInk(ink), mixed: false }]] });
  }, [ink, style]);

  const remove = () => {
    const r = ref.current?.getBoundingClientRect();
    dock.removeOverlay(sceneId, o.uid);
    if (r) edit.poof(r.left + r.width / 2, r.top + r.height / 2);
    edit.say(`Removed ${name} from the desktop.`);
  };

  const onDown = (e: ReactPointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const src = { from: "overlay" as const, uid: o.uid, id: o.id, size: o.size, dx: e.clientX - r.left, dy: e.clientY - r.top };
    beginDrag(e, src, { onDrop: (t, x, y) => applyDrop(sceneId, src, t, x, y) });
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 32 : 8;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      dock.moveOverlay(sceneId, o.uid, Math.max(0, o.x + dx), Math.max(0, o.y + dy));
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove();
    } else if (/^[sml123]$/i.test(e.key)) {
      const size = SIZES[{ s: 0, m: 1, l: 2, "1": 0, "2": 1, "3": 2 }[e.key.toLowerCase() as "s"]];
      dock.resizeOverlay(sceneId, o.uid, size);
      edit.say(`${name}, size ${size}.`);
    }
  };

  // Corner resize: the nearest of the three sizes to where the pointer is.
  const onResize = (e: ReactPointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    let current = o.size;
    const move = (ev: PointerEvent) => {
      const pw = ev.clientX - r.left;
      const ph = ev.clientY - r.top;
      let best = current;
      let bestD = Infinity;
      for (const s of SIZES) {
        const d = (SIZE_PX[s].w - pw) ** 2 + (SIZE_PX[s].h - ph) ** 2;
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      if (best !== current) {
        current = best;
        dock.resizeOverlay(sceneId, o.uid, best);
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      edit.say(`${name}, size ${current}.`);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <motion.div
      ref={ref}
      // Desktop widgets sit on the desktop, under app windows, like on Windows.
      data-desk-w
      className={`absolute z-[4] ${editing ? "overlay-editing" : ""}`}
      style={{
        left: `max(8px, min(${o.x}px, calc(100% - ${w + 8}px)))`,
        top: `max(${minTop}px, min(${o.y}px, calc(100% - ${h + BOTTOM_ROOM}px)))`,
        width: w,
        height: h,
        opacity: hidden ? 0 : 1,
        // Round 16: the same corners as the widget frame's glass (24 on S, 28 on M and L).
        borderRadius: o.size === "S" ? 24 : 28,
        ...(style === "solid" ? null : lift),
      }}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: hidden ? 0 : 1, scale: 1, width: w, height: h }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.16 } }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
    >
      <WidgetCard id={o.id} size={o.size} />
      {editing && (
        <>
          <button
            type="button"
            aria-label={`${name} widget on the desktop, size ${o.size}. Drag or use arrow keys to move. S, M or L resizes. Delete removes.`}
            // Touch: a swipe scrolls the page, a long press picks the widget up.
            className="absolute inset-0 z-40 cursor-grab touch-pan-y rounded-[inherit] active:cursor-grabbing"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={onDown}
            onKeyDown={onKey}
          />
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={remove}
            className="remove-badge edit-badge absolute -left-2 -top-2 z-50 grid h-5 w-5 place-items-center rounded-full"
          >
            <KitMinus12 style={{ width: 11, height: 11 }} />
          </button>
          <span
            aria-hidden
            onPointerDown={onResize}
            className="resize-handle absolute -bottom-1 -right-1 z-50 h-6 w-6 cursor-nwse-resize touch-none"
          />
          <span className="size-tag pointer-events-none absolute bottom-2 left-2 z-50 rounded-[8px] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums" aria-hidden>
            {o.size}
          </span>
        </>
      )}
    </motion.div>
  );
}

/** Widgets the visitor placed on the hero desktop. Rendered inside the desktop. */
export function DesktopWidgets({ avoid = null }: { avoid?: Avoid }) {
  const { scene } = useScene();
  const setup = useSetup();
  const editing = useEditingLate();
  const drag = useDrag();
  const overlays = layoutOf(setup, scene.id).overlays;
  const dragging = drag?.source.from === "overlay" ? drag.source.uid : null;
  const widgetDrag = !!drag && (drag.source.from === "overlay" || drag.source.item.k === "widget");
  return (
    <>
      <AnimatePresence>{widgetDrag && <motion.div key="grid" className="snap-grid pointer-events-none absolute inset-0 z-[3]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden />}</AnimatePresence>
      <AnimatePresence>
        {overlays.map((o) => (
          <OverlayWidget key={o.uid} o={o} editing={editing} hidden={dragging === o.uid} sceneId={scene.id} avoid={editing ? null : avoid} />
        ))}
      </AnimatePresence>
    </>
  );
}

/* ---------- Drag ghost, poofs and announcements ---------- */

function Ghost({ drag }: { drag: DragState }) {
  const src = drag.source;
  const widget = src.from === "overlay" ? src.id : src.item.k === "widget" ? src.item.id : null;
  const big = !!widget && drag.target?.kind === "desktop";
  const size: OverlaySize = src.from === "overlay" ? src.size : "M";
  const dx = big ? (src.from === "overlay" ? src.dx : NEW_GRAB.dx) : 25;
  const dy = big ? (src.from === "overlay" ? src.dy : NEW_GRAB.dy) : 25;
  // Over the desktop the ghost moves in 8px steps: that's where it will land.
  const rect = big ? zones.desktop?.getBoundingClientRect() : undefined;
  // On touch the small ghost floats above the finger, so the finger doesn't hide it.
  const lift = drag.touch && !big ? 36 : 0;
  const x = useTransform(pointer.x, (v) => (rect ? rect.left + snap(v - rect.left - dx) : v - dx));
  const y = useTransform(pointer.y, (v) => (rect ? rect.top + snap(v - rect.top - dy) : v - dy - lift));
  const away = drag.target?.kind === "away" && src.from !== "tray";

  return (
    <motion.div className="pointer-events-none fixed left-0 top-0 z-[90]" style={{ x, y }}>
      <motion.div
        key={big ? "big" : "small"}
        initial={{ scale: 0.9, opacity: 0.6 }}
        animate={{ scale: 1, opacity: away ? 0.55 : 1, rotate: big ? 0 : -3 }}
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className="drag-ghost"
      >
        {big && widget ? (
          <div style={{ width: SIZE_PX[size].w, height: SIZE_PX[size].h }}>
            <WidgetCard id={widget} size={size} />
          </div>
        ) : widget ? (
          <WidgetTile id={widget} size={50} still />
        ) : src.from !== "overlay" && src.item.k === "app" ? (
          <AppIcon app={src.item.id} size={50} />
        ) : null}
      </motion.div>
    </motion.div>
  );
}

const PUFFS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
  const a = (i / 8) * Math.PI * 2 + 0.3;
  return { dx: Math.cos(a) * 30, dy: Math.sin(a) * 30, s: 10 + ((i * 7) % 9) };
});

function Poof({ x, y, reduced }: { x: number; y: number; reduced: boolean }) {
  return (
    <div className="pointer-events-none fixed z-[95]" style={{ left: x, top: y }} aria-hidden>
      {(reduced ? PUFFS.slice(0, 1).map((p) => ({ ...p, dx: 0, dy: 0, s: 28 })) : PUFFS).map((p, i) => (
        <motion.span
          key={i}
          className="poof absolute rounded-full"
          style={{ width: p.s, height: p.s, left: -p.s / 2, top: -p.s / 2 }}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 0.95 }}
          animate={{ x: p.dx, y: p.dy, scale: 1.25, opacity: 0 }}
          transition={{ duration: reduced ? 0.3 : 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        />
      ))}
    </div>
  );
}

export function DragLayer() {
  const { drag, poofs, announce } = useEdit();
  const { reduced } = useSceneFlags();
  return (
    <>
      {drag && <Ghost key={drag.target?.kind ?? "none"} drag={drag} />}
      {poofs.map((p) => (
        <Poof key={p.id} x={p.x} y={p.y} reduced={reduced} />
      ))}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </>
  );
}

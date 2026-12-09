"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { SCENES, type SceneId } from "@/lib/scenes";
import { useSceneFlags, useActiveSceneId } from "@/lib/state";
import { warmSceneWall } from "@/lib/heroWalls";

type Item = { id: SceneId; label: string; key: number; name: string };

/** Each Scene's dot under its key (its accent, Figma Scene key 121:139). */
const SCENE_ACCENT = Object.fromEntries(SCENES.map((s) => [s.id, s.accent])) as Record<SceneId, string>;

const ITEMS: Item[] = [
  { id: "desktop", label: "Desktop", key: 0, name: "Your desktop" },
  ...SCENES.map((s) => ({ id: s.id, label: String(s.key), key: s.key, name: s.name })),
];

/**
 * The Scene keys, as a small glass control on the desktop: Desktop | 1 to 7.
 * The active key wears the Scene's accent, a pill that slides between keys.
 * To the right, the shortcut for the key under the cursor (or the active one):
 * its name and Alt + key. Arrow keys, Home and End move along the row; Alt +
 * digit works anywhere on the page (SceneProvider).
 */
export function SceneKeys({ className = "", style }: { className?: string; style?: CSSProperties }) {
  // The picked Scene, updated in the click itself: the pill moves in the same frame.
  const { setScene, demo, reduced } = useSceneFlags();
  const sceneId = useActiveSceneId();
  const row = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState<SceneId | null>(null);
  const shown = ITEMS.find((i) => i.id === (peek ?? sceneId)) ?? ITEMS[0];
  // Not a WebGL pane: it sits over the strip the dock sits on, so it takes the
  // dock's own blur glass and tone tint (globals.css, "Round 9 fixes (hero)").

  /*
   * Round 17c: the pill slides by transform from key rects cached by a ResizeObserver (its
   * callback runs right after layout, so those reads are free), with no Framer layout
   * measurement: Framer's layoutId measured on every switch, in its read step right after
   * the Scene tokens were written, and forced a full-page style and layout there. It moves
   * on x and scales on X from the key it leaves (FLIP), the radius corrected so the ends
   * stay round. Before the first measure it sits in the active key, as on first paint.
   */
  const keys = useRef<(HTMLButtonElement | null)[]>([]);
  const [geo, setGeo] = useState<{ x: number; y: number; w: number; h: number }[] | null>(null);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setGeo(keys.current.map((b) => (b ? { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight } : { x: 0, y: 0, w: 0, h: 0 }))));
    ro.observe(el);
    for (const b of keys.current) if (b) ro.observe(b);
    return () => ro.disconnect();
  }, []);
  const activeAt = Math.max(0, ITEMS.findIndex((i) => i.id === sceneId));
  const to = geo?.[activeAt];
  const px = useMotionValue(0);
  const ps = useMotionValue(1);
  const radius = useTransform(ps, (k) => `${10 / k}px / 10px`);
  const from = useRef<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    if (!to || !to.w) return;
    const prev = from.current;
    from.current = { x: to.x, w: to.w };
    if (!prev || reduced || (prev.x === to.x && prev.w === to.w)) {
      px.set(to.x);
      ps.set(1);
      return;
    }
    px.set(prev.x);
    ps.set(prev.w / to.w);
    const spring = { type: "spring" as const, stiffness: 520, damping: 38 };
    const a = animate(px, to.x, spring);
    const b = animate(ps, 1, spring);
    return () => {
      a.stop();
      b.stop();
    };
  }, [to, reduced, px, ps]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const buttons = [...(row.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    e.preventDefault();
    const n = buttons.length;
    const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (at + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    buttons[next].focus();
  };

  return (
    <div className={`hk-keys hk14 flex h-11 items-center ${className}`} style={{ borderRadius: 16, ...style }}>
      <div
        ref={row}
        role="group"
        aria-label="Scenes"
        className="relative flex h-full items-center gap-0.5 p-1.5 max-md:flex-1"
        onKeyDown={onKeyDown}
        onPointerLeave={() => setPeek(null)}
      >
        {to && to.w > 0 && (
          <motion.span
            className="hc-seg-pill pointer-events-none absolute left-0 top-0"
            style={{ x: px, scaleX: ps, originX: 0, y: to.y, width: to.w, height: to.h, borderRadius: radius }}
            aria-hidden
          />
        )}
        {ITEMS.map((it, i) => {
          const active = it.id === sceneId;
          const accent = i === 0 ? null : SCENE_ACCENT[it.id];
          return (
            <button
              key={it.id}
              ref={(el) => {
                keys.current[i] = el;
              }}
              type="button"
              aria-pressed={active}
              aria-label={demo ? it.name : `${it.name}, Alt + ${it.key}`}
              title={it.name}
              onClick={() => setScene(it.id)}
              onPointerEnter={() => {
                setPeek(it.id);
                warmSceneWall(it.id);
              }}
              onFocus={() => {
                setPeek(it.id);
                warmSceneWall(it.id);
              }}
              onBlur={() => setPeek(null)}
              className={`hc-seg-key t-title relative grid h-8 place-items-center rounded-[10px] tabular-nums ${
                i === 0 ? "px-3" : "w-[30px] max-md:w-auto max-md:min-w-[26px] max-md:flex-1"
              } ${active ? "is-active" : ""}`}
            >
              {/* Until the keys are measured (first paint), the pill sits in the active key. */}
              {active && !to?.w && <span className="hc-seg-pill absolute inset-0 rounded-[10px]" aria-hidden />}
              <span className={`relative ${accent ? "-mt-1" : ""}`}>{it.label}</span>
              {accent && <span className="absolute bottom-[3px] left-1/2 h-[5px] w-[5px] -translate-x-1/2 rounded-full" style={{ background: accent }} aria-hidden />}
            </button>
          );
        })}
      </div>
      {/* The shortcut, in one quiet line. Hidden from screen readers: each key's label says it already. */}
      {!demo && (
        <span className="hc-seg-hint t-caption whitespace-nowrap pl-1 pr-3.5 max-md:hidden" aria-hidden>
          {peek && peek !== sceneId ? `${shown.name}, Alt + ${shown.key}` : "Alt + key"}
        </span>
      )}
    </div>
  );
}

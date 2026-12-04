"use client";

import { motion } from "framer-motion";
import { Fragment, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { SCENES, type SceneId } from "@/lib/scenes";
import { useSceneFlags, useActiveSceneId } from "@/lib/state";

type Item = { id: SceneId; label: string; key: number; name: string };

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
  const pillId = useId();
  const shown = ITEMS.find((i) => i.id === (peek ?? sceneId)) ?? ITEMS[0];
  // Not a WebGL pane: it sits over the strip the dock sits on, so it takes the
  // dock's own blur glass and tone tint (globals.css, "Round 9 fixes (hero)").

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
    <div className={`glass hk-keys flex h-10 items-center ${className}`} style={{ borderRadius: 12, ...style }}>
      <div
        ref={row}
        role="group"
        aria-label="Scenes"
        className="flex h-full items-center p-[3px] max-md:flex-1"
        onKeyDown={onKeyDown}
        onPointerLeave={() => setPeek(null)}
      >
        {ITEMS.map((it, i) => {
          const active = it.id === sceneId;
          return (
            <Fragment key={it.id}>
              {i === 1 && <span className="hc-seg-rule mx-[3px] h-4 w-px shrink-0" aria-hidden />}
              <button
                type="button"
                aria-pressed={active}
                aria-label={demo ? it.name : `${it.name}, Alt + ${it.key}`}
                onClick={() => setScene(it.id)}
                onPointerEnter={() => setPeek(it.id)}
                onFocus={() => setPeek(it.id)}
                onBlur={() => setPeek(null)}
                className={`hc-seg-key relative grid h-[34px] place-items-center rounded-[9px] text-[12.5px] font-semibold tabular-nums ${
                  i === 0 ? "px-2.5" : "w-[32px] max-md:w-auto max-md:min-w-[26px] max-md:flex-1"
                } ${active ? "is-active" : ""}`}
              >
                {active && (
                  <motion.span
                    layoutId={`hk-pill-${pillId}`}
                    className="hc-seg-pill absolute inset-0 rounded-[9px]"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }}
                  />
                )}
                <span className="relative">{it.label}</span>
              </button>
            </Fragment>
          );
        })}
      </div>
      {/* The shortcut for the key in hand. Hidden from screen readers: each key's label says it already. */}
      {!demo && (
        <span className="hc-seg-hint flex w-[148px] items-center gap-1.5 whitespace-nowrap pl-1.5 pr-3 text-[12.5px] max-md:hidden" aria-hidden>
          <span className="min-w-0 flex-1 truncate">{shown.name}</span>
          <span className="flex shrink-0 items-center gap-1">
            <kbd className="keycap hc-kbd">Alt</kbd>
            <kbd className="keycap hc-kbd">{shown.key}</kbd>
          </span>
        </span>
      )}
    </div>
  );
}

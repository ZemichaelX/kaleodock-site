"use client";

import { motion } from "framer-motion";
import { Fragment, useId, useRef, useState, type KeyboardEvent } from "react";
import { SCENES, type SceneId } from "@/lib/scenes";
import { useScene } from "@/lib/state";

type Item = { id: SceneId; label: string; key: number; name: string };

const ITEMS: Item[] = [
  { id: "desktop", label: "Desktop", key: 0, name: "Your desktop" },
  ...SCENES.map((s) => ({ id: s.id, label: String(s.key), key: s.key, name: s.name })),
];

/**
 * The Scene keys as one glass control: Desktop | 1 to 7. The active key wears
 * the Scene's accent, a pill that slides between keys. To the right, the
 * shortcut for the key under the cursor (or the active one): its name and
 * Alt + key. Arrow keys move along the row; Alt + digit works anywhere.
 */
export function SceneSegments({ className = "" }: { className?: string }) {
  const { scene, setScene, demo, reduced } = useScene();
  const [peek, setPeek] = useState<SceneId | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const pillId = useId();
  const shown = ITEMS.find((i) => i.id === (peek ?? scene.id)) ?? ITEMS[0];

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
    <div className={`flex min-w-0 items-center gap-3 max-md:w-full ${className}`}>
      <div ref={row} role="group" aria-label="Scenes" className="hc-seg flex h-9 shrink-0 items-center max-md:w-full rounded-[12px] p-[3px]" onKeyDown={onKeyDown} onPointerLeave={() => setPeek(null)}>
        {ITEMS.map((it, i) => {
          const active = it.id === scene.id;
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
                className={`hc-seg-key relative grid h-[30px] place-items-center rounded-[8px] text-[12.5px] font-semibold tabular-nums ${
                  i === 0 ? "px-2.5" : "w-[30px] max-md:w-auto max-md:min-w-[26px] max-md:flex-1"
                } ${active ? "is-active" : ""}`}
              >
                {active && (
                  <motion.span
                    layoutId={`hc-seg-pill-${pillId}`}
                    className="hc-seg-pill absolute inset-0 rounded-[8px]"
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
      <span className="hc-seg-hint flex min-w-0 max-md:hidden items-center gap-1.5 whitespace-nowrap text-[12.5px]" aria-hidden>
        <span className="min-w-0 truncate">{shown.name}</span>
        {!demo && (
          <span className="flex shrink-0 items-center gap-1">
            <kbd className="keycap hc-kbd">Alt</kbd>
            <kbd className="keycap hc-kbd">{shown.key}</kbd>
          </span>
        )}
      </span>
    </div>
  );
}

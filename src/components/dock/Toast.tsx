"use client";

import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, type CSSProperties } from "react";
import { useCCState } from "@/components/sections/control/store";
import { measureSoon } from "@/lib/heroLegibility";
import { useEditingLate } from "@/lib/editMode";
import { openFlyout } from "./Flyout";
import { DEMO_TOAST } from "./sample";
import { flyoutStore, notes, tileFlags, toastStore, useStore } from "./store";

/**
 * Round 16: a notification toast (Figma 463:27394; in context 466:27477). It
 * rises from the dock's right end, 12px clear of the dock, right edges lined up
 * (below a top dock, beside a side dock). Never in the Island: the Island keeps
 * its own states.
 *
 * The hero shows one, once per visit: after the hero has been on screen for a
 * while and the visitor has paused (no press, key or wheel for 3 s, no panel
 * open, not editing). Its timers only run while the hero is on screen. It hides
 * after 5 s (the thin bar counts down; hover keeps it open and shows the close
 * button), then waits in the notification list and the bell counts it. With Do
 * not disturb on it goes straight to the list. Motion (392:21289): in, opacity
 * and Y 14 to 0 (spring 420/34); out, opacity and Y 0 to 8, 180 ms; reduced
 * motion: opacity only (150 / 120 ms).
 */

const SHOWN_KEY = "kd-toast-v1";
/** How long the hero must be on screen first, and how quiet the visitor must have been. */
const SEEN_MS = 9000;
const QUIET_MS = 3000;

export function DockToast({ place, reduced, from }: { place: CSSProperties; reduced: boolean; from: { x?: number; y?: number } }) {
  const t = useStore(toastStore);
  const editing = useEditingLate();
  const cc = useCCState();
  const box = useRef<HTMLDivElement>(null);

  const hold = tileFlags().toast === "hold";

  // The arrival: once per visit, while the hero is on screen and the visitor is quiet.
  useEffect(() => {
    if (t.phase !== "idle") return;
    const flag = tileFlags().toast;
    try {
      if (!flag && sessionStorage.getItem(SHOWN_KEY)) return;
    } catch {
      // storage blocked: once per page load
    }
    const host = document.querySelector<HTMLElement>("#top");
    if (!host) return;
    let seen = 0;
    let since = 0;
    let visible = false;
    let timer = 0;
    let last = 0;
    const need = flag ? 800 : SEEN_MS;
    const arm = () => {
      window.clearTimeout(timer);
      if (!visible) return;
      const now = performance.now();
      const left = Math.max(need - (seen + (now - since)), flag ? 0 : QUIET_MS - (now - last), 0);
      timer = window.setTimeout(fire, Math.max(50, left));
    };
    const fire = () => {
      const now = performance.now();
      const busy = !flag && (now - last < QUIET_MS || flyoutStore.get() !== null || document.querySelector(".wpk-panel, .edit-tray[data-open]"));
      if (busy || seen + (now - since) < need || document.visibilityState !== "visible") return arm();
      try {
        sessionStorage.setItem(SHOWN_KEY, "1");
      } catch {
        // fine
      }
      cleanup();
      // The Scenes hint sits just above the dock's right end: the toast stacks above it, 8px apart.
      const hint = document.querySelector<HTMLElement>("#top .scene-hint");
      toastStore.set({ phase: "shown", hover: false, tone: document.querySelector<HTMLElement>("#top .kdock")?.closest<HTMLElement>("[data-tone]")?.dataset.tone, lift: hint ? hint.offsetHeight + 16 : 0 });
    };
    const poke = () => {
      last = performance.now();
      arm();
    };
    const io = new IntersectionObserver(([e]) => {
      const now = performance.now();
      if (e.isIntersecting && e.intersectionRatio > 0.5) {
        if (!visible) since = now;
        visible = true;
        arm();
      } else {
        if (visible) seen += now - since;
        visible = false;
        window.clearTimeout(timer);
      }
    }, { threshold: [0, 0.5, 1] });
    io.observe(host);
    window.addEventListener("pointerdown", poke, { passive: true });
    window.addEventListener("keydown", poke, { passive: true });
    window.addEventListener("wheel", poke, { passive: true });
    const cleanup = () => {
      io.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", poke);
      window.removeEventListener("keydown", poke);
      window.removeEventListener("wheel", poke);
    };
    return cleanup;
  }, [t.phase]);

  // Do not disturb: no toast, straight to the list.
  useEffect(() => {
    if (t.phase === "shown" && cc.dnd) {
      notes.land();
      toastStore.set({ phase: "gone", hover: false });
    }
  }, [t.phase, cc.dnd]);

  const shown = t.phase === "shown" && !cc.dnd && !editing;
  useEffect(() => {
    if (!shown) return;

    measureSoon();
  }, [shown]);

  const leave = () => {
    notes.land();
    toastStore.set({ phase: "gone", hover: false });
  };

  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          ref={box}
          key="toast"
          role="status"
          aria-live="polite"
          data-tone={t.tone}
          className="td-toast gc-surface gc-raised pointer-events-auto absolute z-40 flex w-[360px] max-w-[calc(100%-32px)] flex-col gap-3 rounded-[20px] p-4"
          style={{ ...place, marginBottom: t.lift || undefined }}
          data-hover={t.hover || hold ? "" : undefined}
          onPointerEnter={() => toastStore.set((s) => (s.hover ? s : { ...s, hover: true }))}
          onPointerLeave={() => toastStore.set((s) => (s.hover ? { ...s, hover: false } : s))}
          onFocus={() => toastStore.set((s) => (s.hover ? s : { ...s, hover: true }))}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) toastStore.set((s) => (s.hover ? { ...s, hover: false } : s));
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              leave();
            }
          }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: from.x ? from.x * 1.75 : 0, y: from.y ? from.y * 1.75 : 0 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, y: from.y ? -from.y : 0, x: from.x ? -from.x : 0, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
          transition={reduced ? { duration: 0.15 } : { type: "spring", stiffness: 420, damping: 34 }}
        >
          <div className="flex items-start gap-3">
            <span className="td-well grid h-8 w-8 shrink-0 place-items-center rounded-[8px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={DEMO_TOAST.logo} alt="" width={20} height={20} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex gap-2">
                <span className="t-caption text-[var(--ink-2)]">{DEMO_TOAST.app}</span>
                <span className="flex-1" />
                <span className="t-caption text-[var(--ink-2)]">{t.hover || hold ? "Kept open" : "now"}</span>
              </span>
              <span className="t-title text-[var(--ink)]">{DEMO_TOAST.title}</span>
              <span className="td-toast-body text-[12px] font-medium leading-4 text-[var(--ink-2)]">{DEMO_TOAST.body}</span>
            </span>
            <button type="button" aria-label="Dismiss" onClick={leave} className="td-x td-toast-x grid h-6 w-6 shrink-0 place-items-center rounded-full">
              <KitClose16 aria-hidden style={{ width: 16, height: 16 }} />
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                toastStore.set({ phase: "gone", hover: false });
              }}
              className="td-well td-btn flex-1 rounded-[10px] px-3 py-2 text-[12px] font-medium leading-4 text-[var(--ink)]"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={() => {
                leave();
                openFlyout("notes", false);
                notes.seen();
              }}
              className="td-well td-btn flex-1 rounded-[10px] px-3 py-2 text-[12px] font-medium leading-4 text-[var(--ink)]"
            >
              Show in list
            </button>
          </div>
          {!hold && (
            <span className="td-count block h-0.5 overflow-hidden rounded-[1px]" aria-hidden>
              <span className="td-count-bar block h-full w-full origin-left rounded-[1px]" onAnimationEnd={leave} />
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

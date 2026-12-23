"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { onPickerRequest, setWallpaperPickerOpen, takePickerRequest, useHeroPick } from "@/lib/customWallpaper";
import { scrollToY } from "@/lib/smoothScroll";
import { getActiveSceneId } from "@/lib/state";
import { useEditingLate } from "@/lib/editMode";
import { wallTileStyle } from "@/lib/wallFocal";
import { useScene } from "@/lib/state";
import { WallpaperPicker, placePicker, type PickerPos } from "./WallpaperPicker";

/**
 * The dock's wallpaper button (round 8, point 13). It sits in the dock's
 * system group, next to Edit, at the same 40px size, and opens the wallpaper
 * picker (WallpaperPicker.tsx) above it.
 *
 * Round 9: the button shows a tiny copy of the wallpaper on screen (the
 * Scene's pick, or the Scene's own) and says which one in its label
 * ("Wallpaper: Silk"); it follows a pick and a Scene switch.
 *
 * Ownership: the dock (Dock.tsx) only places this button. Everything the
 * button does (the picker panel, its state, keyboard, bottom sheet on phones)
 * lives here, in WallpaperPicker.tsx and in the shared wallpaper store
 * (lib/customWallpaper.ts), so the dock code and the picker code never edit
 * the same lines.
 */
export function WallpaperButton({ vertical, marginBottom }: { vertical: boolean; marginBottom?: number }) {
  const [open, setOpen] = useState<false | { keyboard: boolean; at: PickerPos; arrive?: string }>(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const editing = useEditingLate();
  const { scene, setScene } = useScene();
  // The button shows the wallpaper on screen: the Scene's pick, or its own.
  // The visitor's pick, else the Desktop's night pair on a dark system (round 17).
  const pick = useHeroPick(scene.id);
  const current = pick ? pick.name : scene.id === "desktop" ? "the default" : `the ${scene.name} Scene’s own`;
  // Round 24b (owner): the thumbnail is whole from the first paint; only a later change fades in.
  const thumbKey = pick ? pick.thumb : scene.id;
  const [firstThumb] = useState(thumbKey);

  // Edit mode takes the dock over: the picker closes when it opens.
  const [wasEditing, setWasEditing] = useState(editing);
  if (editing !== wasEditing) {
    setWasEditing(editing);
    if (editing && open) setOpen(false);
  }

  const showing = !!open && !editing;
  useEffect(() => {
    setWallpaperPickerOpen(showing);
    return () => setWallpaperPickerOpen(false);
  }, [showing]);

  /*
   * Round 10 (owner): a pick made in the home page's teaser or on /wallpapers
   * lands here. The page smooth-scrolls to the hero (instant with reduced
   * motion), the Scene it was picked for comes on, and the picker opens with
   * that wallpaper's set and thumbnail highlighted. Checked on mount too: the
   * request survives the move from /wallpapers to / (sessionStorage).
   */
  useEffect(() => {
    let cancelled = false;
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
    const go = async () => {
      const req = takePickerRequest();
      if (!req) return;
      if (window.scrollY > 2) {
        scrollToY(0);
        const t0 = performance.now();
        while (!cancelled && window.scrollY > 2 && performance.now() - t0 < 3000) await frame();
      }
      if (cancelled) return;
      if (getActiveSceneId() !== req.scene) setScene(req.scene);
      // The Scene's switch and the dock settle in the next frames.
      for (let i = 0; i < 6; i++) await frame();
      const el = btn.current;
      if (cancelled || !el) return;
      setOpen({ keyboard: false, at: placePicker(el, vertical), arrive: req.id });
    };
    void go();
    const off = onPickerRequest(() => void go());
    return () => {
      cancelled = true;
      off();
    };
  }, [vertical, setScene]);

  // If the dock steps aside (over a section with its own dock), the picker goes with it.
  useEffect(() => {
    const el = btn.current;
    if (!open || !el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && el.closest("[data-tucked]")) setOpen(false);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [open]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        // Truth check (owner): the app's dock has no wallpaper button; this is the page's own control, like Edit.
        aria-label={`This page's wallpaper: ${current}`}
        aria-haspopup="dialog"
        aria-expanded={!!open}
        aria-controls={open ? panelId : undefined}
        title="This page's wallpaper"
        // detail is 0 for a keyboard click (Enter or Space): then focus moves into the panel.
        // The panel is placed against the button here, in the click (one layout read).
        onClick={(e) => {
          if (open) return setOpen(false);
          // Picking for the Scene on screen: hold the phones-only Scene loop (it pauses after a user's Scene choice).
          setScene(scene.id);
          setOpen({ keyboard: e.detail === 0, at: placePicker(e.currentTarget, vertical) });
        }}
        className={`edit-btn wpk-btn flex shrink-0 items-center justify-center rounded-[12px] ${vertical ? "h-10 w-10 self-center" : "h-11 w-12 self-center"} ${open ? "is-on" : ""}`}
        style={vertical ? undefined : { marginBottom }}
      >
        {/* The wallpaper on screen, cropped on its subject (round 25, wallFocal.ts); keyed so a new one fades in (opacity only). */}
        <span
          key={thumbKey}
          className={`wpk-btn-thumb block rounded-[6px] ${thumbKey === firstThumb ? "" : "is-new"} ${vertical ? "h-[18px] w-[24px]" : "h-[22px] w-8"}`}
          style={vertical ? wallTileStyle(scene.id, pick?.thumb, 24, 18) : wallTileStyle(scene.id, pick?.thumb, 32, 22)}
          aria-hidden
        />
      </button>
      <AnimatePresence>
        {open && !editing && (
          <WallpaperPicker
            key="picker"
            id={panelId}
            anchor={btn}
            at={open.at}
            vertical={vertical}
            focusOnOpen={open.keyboard}
            arrive={open.arrive}
            onClose={(refocus) => {
              setOpen(false);
              if (refocus) btn.current?.focus();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

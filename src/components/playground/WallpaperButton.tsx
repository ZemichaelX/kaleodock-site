"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { setWallpaperPickerOpen, useScenePick } from "@/lib/customWallpaper";
import { useEditingLate } from "@/lib/editMode";
import { wallpaperCss } from "@/lib/scenes";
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
  const [open, setOpen] = useState<false | { keyboard: boolean; at: PickerPos }>(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const editing = useEditingLate();
  const { scene, setScene } = useScene();
  // The button shows the wallpaper on screen: the Scene's pick, or its own.
  const pick = useScenePick(scene.id);
  const current = pick ? pick.name : scene.id === "desktop" ? "the default" : `the ${scene.name} Scene’s own`;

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
        aria-label={`Wallpaper: ${current}`}
        aria-haspopup="dialog"
        aria-expanded={!!open}
        aria-controls={open ? panelId : undefined}
        title={`Wallpaper: ${current}`}
        // detail is 0 for a keyboard click (Enter or Space): then focus moves into the panel.
        // The panel is placed against the button here, in the click (one layout read).
        onClick={(e) => {
          if (open) return setOpen(false);
          // Picking for the Scene on screen: hold the phones-only Scene loop (it pauses after a user's Scene choice).
          setScene(scene.id);
          setOpen({ keyboard: e.detail === 0, at: placePicker(e.currentTarget, vertical) });
        }}
        className={`edit-btn wpk-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${vertical ? "self-center" : "self-end"} ${open ? "is-on" : ""}`}
        style={vertical ? undefined : { marginBottom }}
      >
        {/* A tiny copy of the wallpaper on screen; keyed so a new one fades in (opacity only). */}
        <span
          key={pick ? pick.thumb : scene.id}
          className="wpk-btn-thumb block h-[18px] w-[24px] rounded-[5px]"
          style={pick ? { backgroundImage: `url("${pick.thumb}")` } : { background: wallpaperCss(scene) }}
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

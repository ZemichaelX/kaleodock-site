"use client";

import { Image16Regular } from "@fluentui/react-icons";

/**
 * The dock's wallpaper button (round 8, point 13). It sits in the dock's
 * system group, next to Edit, at the same 40px size.
 *
 * Ownership: the dock (Dock.tsx) only places this button. Everything the
 * button does (the picker panel, its state, keyboard, bottom sheet on phones)
 * lives here and in the shared wallpaper store, so the dock code and the
 * picker code never edit the same lines.
 */
export function WallpaperButton({ vertical, marginBottom }: { vertical: boolean; marginBottom?: number }) {
  return (
    <button
      type="button"
      aria-label="Wallpaper"
      className={`edit-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${vertical ? "self-center" : "self-end"}`}
      style={vertical ? undefined : { marginBottom }}
    >
      <Image16Regular style={{ width: 16, height: 16 }} />
    </button>
  );
}

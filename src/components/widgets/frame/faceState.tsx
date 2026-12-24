"use client";

import { createContext, useContext } from "react";

/**
 * A widget's states beyond its default (design-handoff round 51 and 52). Desks, the hero and
 * every card show the first state; the detail view on /widgets adds a State switch for the
 * widgets listed here. `sizes` limits a state to the sizes Design drew it at.
 *
 *   Export progress: Writing (a file growing), Paused (a file that hasn't grown for 10 s:
 *     neutral chip, no dot, 0 MB/s), Done (Exported, Open folder).
 *   Live timer: Live, and Set up at L (the 40 px broadcast tile above "Set up OBS").
 */
export type FaceStateOption = {
  id: string;
  label: string;
  sizes?: ("S" | "M" | "L")[];
  /** Drawn in Clear glass only so far (Design is adding Prism, Frost and Solid): the detail view shows it in Clear. */
  clearOnly?: boolean;
};

export const FACE_STATES: Record<string, FaceStateOption[]> = {
  "Export progress": [
    { id: "writing", label: "Writing" },
    { id: "paused", label: "Paused", clearOnly: true },
    { id: "done", label: "Done", clearOnly: true },
  ],
  "Live timer": [
    { id: "live", label: "Live" },
    { id: "setup", label: "Set up", sizes: ["L"] },
  ],
};

/** The states a widget offers at a size (none for most widgets). */
export const faceStates = (name: string, size: "S" | "M" | "L") => (FACE_STATES[name] ?? []).filter((s) => !s.sizes || s.sizes.includes(size));

const Ctx = createContext<string | undefined>(undefined);
export const FaceStateProvider = Ctx.Provider;
/** The state a face draws: the one picked in the detail view, else `fallback` (the default). */
export const useFaceState = (fallback: string) => useContext(Ctx) ?? fallback;

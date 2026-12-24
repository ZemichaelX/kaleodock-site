/**
 * The hero desktop's fixed measures, in one place for its layout (Hero.tsx), the dock
 * (dockSetup.ts), the Island (IslandShell.tsx) and the head script (heroBoot.ts), which places
 * the headline for a saved dock setup before anything has loaded. No "use client": the server
 * reads these too.
 */
/** The Island's top from md up, and on phones. */
export const ISLAND_TOP = 96;
export const ISLAND_TOP_NARROW = 80;
/** The Island pill's height. */
export const ISLAND_H = 44;
/** The Scene keys: the gap above the dock (phones: narrow) and their row's height. */
export const KEYS_GAP = 20;
export const KEYS_GAP_NARROW = 12;
export const KEYS_H = 44;
/** The column's clearance below the Island and above the Scene keys. */
export const CARD_CLEAR = 16;
/** The dock bar's height per size (round 17c: the app's S 48, M 62, L 76). */
export const DOCK_BARS = { S: 48, M: 62, L: 76 } as const;

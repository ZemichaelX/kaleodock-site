import { GLASS_STYLES, SCENES, SCENE_COUNT, SCENE_COUNT_WORD } from "@/lib/scenes";
import { CATALOG_LAUNCH } from "@/lib/widgetCatalog";

/**
 * Round 25: the changelog (Figma "Changelog entry" 661:56040, "Changelog - 1440" 661:56436),
 * newest first. Only real items go in. `date` is the release day as YYYY-MM-DD; until it is
 * set, the entry reads "Launch day". Counts come from the code (widgets from the catalogue,
 * Scenes and glass styles from scenes.ts), never typed by hand.
 */
export type Release = {
  version: string;
  /** YYYY-MM-DD, or null until the release ships ("Launch day"). */
  date: string | null;
  /** An optional chip under the date (the Figma component's "First release"). */
  tag?: string;
  new?: string[];
  improved?: string[];
  fixed?: string[];
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : (xs[0] ?? ""));
const glass = GLASS_STYLES.map((g) => g.label);
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

export const RELEASES: Release[] = [
  {
    version: "0.1.0",
    date: null,
    new: [
      "A dock that replaces the Windows taskbar, on any screen edge, in three sizes.",
      // Figma "Changelog - 1440" 767:61954 (and 767:61958 at 390).
      "The dock can hide itself, always or only when a window is in the way, so windows get the whole screen.",
      "The Island at the top of the screen: now playing, timers, charging, app launched and Do not disturb.",
      `${cap(SCENE_COUNT_WORD)} Scenes, ${SCENES[0].name} to ${SCENES[SCENES.length - 1].name}, each one key away with Alt+1 to Alt+${SCENE_COUNT}.`,
      `${CATALOG_LAUNCH} widgets at launch, in the dock or on the desktop, in S, M or L.`,
      // 2026-12-16: the File shelf, a widget at launch (it is in the count above too).
      "A File shelf widget: drop files on it, then drag them into any app later. It keeps links on this PC, never copies.",
      `${cap(WORDS[glass.length] ?? String(glass.length))} glass styles: ${list(glass)}.`,
      "A wallpaper library for every Scene, or a folder of your own on rotation.",
      "Control Center from the dock: Wi-Fi, Bluetooth, volume, brightness, Do not disturb and more.",
      "Smart moments: Focus when a meeting starts, pause music when a call starts, and quiet hours.",
      "Window previews, app menus and an attention glow in the dock.",
      "Close Kaleo Dock and the Windows taskbar comes back.",
    ],
  },
];

/** The version the docs are written for ("For Kaleo Dock 0.1.0"). */
export const LATEST_VERSION = RELEASES[0].version;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Launch day" until the date is set, then "20 December 2026" (the legal pages' style). */
export function releaseDate(r: Release) {
  if (!r.date) return "Launch day";
  const [y, m, d] = r.date.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

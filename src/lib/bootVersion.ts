import { WALL_FILES } from "./wallFiles";
import { OWN_SETS, PAINTED, type Wallpaper } from "./wallpapers";

/**
 * First paint (24 Dec): the version of everything a saved first-paint record (lib/bootPick.ts)
 * depends on: the wallpaper files and every wallpaper's tones. A changed or removed wallpaper
 * changes it, and the head script then ignores an older record. Server only (heroBoot.ts).
 */
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
const tonesOf = (list: Wallpaper[] | undefined) => (list ?? []).map((w) => [w.id, w.wall ?? w.full, w.tone, w.veil, w.topTone, w.topVeil, w.strip, w.hidden ? 1 : 0]);
// The record's own format too: since the follow-up of 24 Dec an item's index counts the shown
// elements only (heroLegibility.ts inkOf), so a record keyed the old way is ignored once.
const FORMAT = "ink-shown-1";
export const BOOT_VERSION = hash(JSON.stringify([FORMAT, WALL_FILES, Object.values(OWN_SETS).map(tonesOf), tonesOf(PAINTED)]));

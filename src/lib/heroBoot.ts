import { DARK_QUERY, NIGHT_DESKTOP_ID, NIGHT_DESKTOP_WALL } from "./nightPair";
import { DESKTOP } from "./scenes";
import { wallColor, type WallId } from "./wallImages";
import { OWN_SETS } from "./wallpapers";

/**
 * Round 18 (owner): the hero's first paint has the right ink.
 *
 * The site always opens on the Desktop Scene, but its wallpaper depends on something only
 * the browser knows: a dark system gets Four petals at night (the hero's <picture> picks it
 * by media query, so the wallpaper itself was right from the first frame). Its ink, the
 * dock's tone and the nav's glass were only set after hydration (HeroCustomWall), so until
 * then the headline painted dark on the dark wallpaper.
 *
 * This script, inlined in <head> by the root layout, runs before the first paint, on the
 * home page only:
 * - <html>: data-wall-dock, data-wall-tone, data-wall-veil (the dock and the Scene keys),
 *   data-wall-clash (the nav's glass, over a wallpaper of the opposite tone) and the
 *   background, the wallpaper's own colour, for the frames before the hero is parsed;
 * - .desktop, once the parser reaches it: data-wall-ink (the headline, the email card, the
 *   Island and the widgets) and data-wall-top-veil. A MutationObserver callback runs at the
 *   microtask checkpoint, before the browser can paint the element it reports.
 * HeroCustomWall writes the same values from hydration on (it leaves these alone until the
 * wallpaper store knows the scheme), so nothing changes at hydration.
 *
 * A wallpaper the visitor picked (localStorage) is not on screen yet at first paint: it
 * fades in once decoded, and the ink changes with it, as before.
 */
type Boot = {
  tone: string;
  veil: string;
  topVeil: string;
  ink?: string;
  clash?: 1;
  page: string;
};

function profile(): { day: Boot; night: Boot | null } {
  const day: Boot = {
    tone: DESKTOP.wallTone,
    veil: DESKTOP.wallVeil ?? "near",
    topVeil: DESKTOP.topVeil ?? "near",
    page: wallColor(DESKTOP.image as WallId),
  };
  const w = OWN_SETS.desktop?.find((x) => x.id === NIGHT_DESKTOP_ID);
  if (!w) return { day, night: null };
  // As HeroCustomWall: the desktop's ink follows the tone behind the Island; the nav keeps the
  // Scene's ink and gets the more opaque glass when they clash.
  const ink = (w.topTone ?? w.tone) === "dark" ? "light" : "dark";
  const night: Boot = {
    tone: w.tone ?? "dark",
    veil: w.veil ?? "near",
    topVeil: w.topVeil ?? "near",
    ink,
    page: wallColor(NIGHT_DESKTOP_WALL),
  };
  if (ink !== DESKTOP.ink) night.clash = 1;
  return { day, night };
}

const { day, night } = profile();

export const HERO_BOOT_SCRIPT = `(function(){try{if(location.pathname!=="/")return;var w=${JSON.stringify(day)},n=${JSON.stringify(night)};if(n&&matchMedia(${JSON.stringify(DARK_QUERY)}).matches)w=n;var h=document.documentElement,s=h.dataset;s.wallDock="";s.wallTone=w.tone;s.wallVeil=w.veil;if(w.clash)s.wallClash="";h.style.background=w.page;var m=new MutationObserver(function(){var d=document.querySelector(".desktop");if(!d)return;m.disconnect();if(w.ink)d.dataset.wallInk=w.ink;d.dataset.wallTopVeil=w.topVeil});m.observe(h,{childList:true,subtree:true});document.addEventListener("DOMContentLoaded",function(){m.disconnect()})}catch(e){}})()`;

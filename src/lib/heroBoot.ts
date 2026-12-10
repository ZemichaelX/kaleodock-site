import { DARK_QUERY, NIGHT_DESKTOP_ID, NIGHT_DESKTOP_WALL } from "./nightPair";
import { DESKTOP } from "./scenes";
import { wallColor, type WallId } from "./wallImages";
import { OWN_SETS } from "./wallpapers";
import { toneForInk, type Tone } from "./tone";

/**
 * Round 25 (owner): tone at first paint, on every route (docs/tone.md).
 *
 * The server HTML has every surface's tone (data-tone). What depends on the visitor is set
 * here, in the one head script, before the first paint; after that only lib/tone.ts changes a
 * tone. Today one thing on the site depends on the visitor at first paint:
 * - the home page on a dark system: the Desktop opens on its night pair (Four petals at night;
 *   the hero's <picture> picks it by media query, so the wallpaper is right from the first
 *   frame). Its tones: the desktop (behind the Island), the dock zone, and the nav (which
 *   follows the desktop until its own patch is measured).
 * Not at first paint, on purpose: a wallpaper the visitor picked is not on screen yet (it fades
 * in once decoded), so its tone comes with it, when it is more than half painted; the launched
 * preview (?checkout=1) changes the nav's button, not a tone; the system theme does not change
 * any other page (they are light pages).
 *
 * How: <html> gets data-wall-tone and data-wall-veil (the dock's glass tint) and the page
 * colour at once; each surface of a group ([data-tone-group]) gets its data-tone as the parser
 * reaches it. A MutationObserver callback runs at the microtask checkpoint, before the browser
 * can paint the element it reports (round 18). React renders those attributes as constants,
 * so it never writes them back.
 */
type Boot = {
  /** Path this applies to. */
  path: string;
  /** Tones per group. */
  tones: Partial<Record<"desk" | "dock" | "nav", Tone>>;
  /** html[data-wall-tone], html[data-wall-veil], .desktop[data-wall-top-veil], the page colour. */
  wallTone: string;
  veil: string;
  topVeil: string;
  page: string;
};

function night(): Boot | null {
  const w = OWN_SETS.desktop?.find((x) => x.id === NIGHT_DESKTOP_ID);
  if (!w) return null;
  // As HeroCustomWall: the desktop follows the tone behind the Island, the dock the bottom strip.
  const desk: Tone = w.topTone ?? w.tone ?? toneForInk(DESKTOP.ink);
  return {
    path: "/",
    tones: { desk, dock: w.tone ?? "dark", nav: desk },
    wallTone: w.tone ?? "dark",
    veil: w.veil ?? "near",
    topVeil: w.topVeil ?? "near",
    page: wallColor(NIGHT_DESKTOP_WALL as WallId),
  };
}

const NIGHT = night();

export const HERO_BOOT_SCRIPT = `(function(){try{var n=${JSON.stringify(NIGHT)};if(!n||location.pathname!==n.path||!matchMedia(${JSON.stringify(DARK_QUERY)}).matches)return;var h=document.documentElement,s=h.dataset;s.wallDock="";s.wallTone=n.wallTone;s.wallVeil=n.veil;h.style.background=n.page;var t=n.tones,put=function(){for(var g in t){var l=document.querySelectorAll('[data-tone-group="'+g+'"]');for(var i=0;i<l.length;i++)if(l[i].dataset.tone!==t[g])l[i].dataset.tone=t[g]}var d=document.querySelector(".desktop");if(d)d.dataset.wallTopVeil=n.topVeil};var m=new MutationObserver(put);m.observe(h,{childList:true,subtree:true});document.addEventListener("DOMContentLoaded",function(){put();m.disconnect()})}catch(e){}})()`;

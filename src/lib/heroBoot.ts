import { BOOT_KEY, INK_VERSION } from "./bootPick";
import { BOOT_VERSION } from "./bootVersion";
import { DARK_QUERY, NIGHT_DESKTOP_ID, NIGHT_DESKTOP_WALL, NIGHT_FOLLOWS_SYSTEM } from "./nightPair";
import { DESKTOP } from "./scenes";
import { CARD_CLEAR, DOCK_BARS, ISLAND_H, ISLAND_TOP, KEYS_GAP, KEYS_H } from "./heroMetrics";
import { DOCK_BOTTOM, DOCK_TOP } from "./trayHeight";
import { heroPreloadsPaired, wallColor, type WallId } from "./wallImages";
import { OWN_SETS } from "./wallpapers";
import { toneForInk, type Tone } from "./tone";

/**
 * Round 25 (owner): tone at first paint, on every route (docs/tone.md).
 *
 * The server HTML has every surface's tone (data-tone). What depends on the visitor is set
 * here, in the one head script, before the first paint; after that only lib/tone.ts changes a
 * tone. Since KD-663 (lib/nightPair.ts) that is only a saved Desktop pick (below). With
 * NIGHT_FOLLOWS_SYSTEM on, one more thing depends on the visitor at first paint:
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

const NIGHT = NIGHT_FOLLOWS_SYSTEM ? night() : null;

/**
 * First paint (24 Dec): the light Desktop's own values on a light system too. The server HTML has
 * its group tones; <html>'s wall tone and veil (the dock's tint) were left to hydration, and the
 * dock's glass changed a little then.
 */
const DAY = {
  path: "/",
  tones: {},
  wallTone: DESKTOP.wallTone,
  veil: DESKTOP.wallVeil ?? "near",
  topVeil: DESKTOP.topVeil ?? "near",
  page: "",
};

/*
 * First paint (owner, 24 Dec): the first painted frame already is what the visitor chose.
 * - A Desktop pick saved with its first-paint record (lib/bootPick.ts): its tones, veils and page
 *   colour on <html> and the groups, its file worked out for this screen exactly as heroSrc does,
 *   preloaded at once and painted as the hero's wallpaper (html[data-boot-pick], --boot-pick; the
 *   page colour until it arrives). The default <picture> is hidden and, lazy, never fetched.
 *   window.__kdBoot = { id, src } tells the client which file is on screen.
 * - Otherwise the default hero's preloads (moved here from React's preload(), which put them in
 *   <head> ahead of this script, so a pick's visit fetched the default too), and on a dark system
 *   the night pair's tones as before.
 * - A saved dock setup that differs from the default: html[data-dock-pending] holds back what it
 *   moves ("dock": the dock; "hero", another edge or size from md up: the Island, the desk widgets,
 *   the Scene keys and the glass trays too) until React has laid it out (Hero.tsx, dockSetup.ts):
 *   never the default dock first. The headline and the signup never wait: for another edge or size
 *   the script gives them their places at once (--boot-*, globals.css), the same Hero.tsx works out.
 *   Follow-up (24 Dec): the hold lifts after 2.5 s whatever happens (a tab in the background draws
 *   no frame, a script may fail before hydration); the headline's place (html[data-boot-place])
 *   stays until React has laid out the same. A script that fails to load marks html
 *   [data-scripts-failed] at once (and a page not hydrated after 8 s): the server's dock shows
 *   then (it otherwise waits, transparent, to be fitted to the window, #31) and nothing is held.
 */
const BOOT_DATA = {
  path: "/",
  v: BOOT_VERSION,
  iv: INK_VERSION,
  key: BOOT_KEY,
  picks: "kaleo:wallpaper-picks:v1",
  dock: "kaleo-dock-setup-v1",
  m: { bars: DOCK_BARS, islandTop: ISLAND_TOP, islandH: ISLAND_H, keysGap: KEYS_GAP, keysH: KEYS_H, clear: CARD_CLEAR, dockBottom: DOCK_BOTTOM, dockTop: DOCK_TOP },
  dark: DARK_QUERY,
  ownLight: DESKTOP.image,
  ownDark: NIGHT_DESKTOP_WALL,
  night: NIGHT,
  day: DAY,
  pre: heroPreloadsPaired(DESKTOP.image as WallId, NIGHT_DESKTOP_WALL as WallId),
};

export const HERO_BOOT_SCRIPT = `(function(D){try{window.__kdBootV=D.v;var h=document.documentElement,s=h.dataset,ls=window.localStorage;if(location.pathname!==D.path)return;
var dark=matchMedia(D.dark).matches,narrow=innerWidth<768;
try{var ds=JSON.parse(ls.getItem(D.dock)||"null");if(ds&&typeof ds==="object"&&ds.layouts){var lvl="",M=D.m,ed=narrow?"bottom":ds.edge||"bottom",sz=narrow?"M":ds.size||"M";if(ed!=="bottom"||sz!=="M")lvl="hero";else if(ds.shape==="pill"||(ds.battery&&ds.battery!=="liquid")||ds.layouts.desktop)lvl="dock";
if(lvl==="hero"){var bar=M.bars[sz]||M.bars.M,sd=ed==="left"||ed==="right",tp=ed==="top",ins=sd?bar+24:0,it=tp?M.dockTop+bar+12:M.islandTop,kb=sd||tp?24:M.dockBottom+bar+M.keysGap,st=h.style;st.setProperty("--boot-box-top",it+M.islandH+M.clear+"px");st.setProperty("--boot-box-b",kb+M.keysH+M.clear+"px");st.setProperty("--boot-work-l",(ed==="left"?ins:0)+"px");st.setProperty("--boot-work-r",(ed==="right"?ins:0)+"px");s.bootPlace=""}
if(lvl){s.dockPending=lvl;setTimeout(function(){delete s.dockPending},2500)}}}catch(e){}
addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="SCRIPT"){s.scriptsFailed="";delete s.dockPending}},true);setTimeout(function(){if(!("hydrated" in s))s.scriptsFailed=""},8000);
var r=null;try{var rr=JSON.parse(ls.getItem(D.key)||"null"),pk=JSON.parse(ls.getItem(D.picks)||"{}");if(rr&&rr.v===D.v&&pk&&pk.desktop===rr.id&&!(rr.wall&&rr.wall===(dark?D.ownDark:D.ownLight)))r=rr}catch(e){}
var head=document.head,link=function(o){var l=document.createElement("link");l.rel="preload";l.as="image";l.setAttribute("fetchpriority","high");for(var k in o)if(o[k])l.setAttribute(k,o[k]);head.appendChild(l)};
var b=null;
if(r){var ik=r.ink&&r.iv===D.iv&&(r.ink[innerWidth+"x"+innerHeight]||r.ink[narrow?"n":"w"]),nv=ik?ik.nav:0;var src=r.src;if(!src){var rc=r.recipe,bd=null;for(var i=0;i<rc.bands.length;i++){if(!rc.bands[i][0]||matchMedia(rc.bands[i][0]).matches){bd=rc.bands[i];break}}if(!bd)bd=rc.bands[rc.bands.length-1];var need=Math.max(innerWidth,innerHeight*bd[3])*(window.devicePixelRatio||1),ws=bd[2],w=ws[ws.length-1];for(var j=0;j<ws.length;j++)if(ws[j]>=need*0.96){w=ws[j];break}src=rc.dir+"/hero-"+bd[1]+"-"+w+".avif?v="+rc.ver}
link({href:src});window.__kdBoot={id:r.id,src:src,nav:nv||0};s.bootPick="";if(r.src&&!ik)s.bootGuard="";h.style.setProperty("--boot-pick",'url("'+src+'")');h.style.setProperty("--boot-page",r.page);
b={tones:{desk:r.topTone,dock:r.tone,nav:nv?nv[0]:r.topTone},navMix:!!(nv&&nv[1]),items:ik?ik.items:null,wallTone:r.tone,veil:r.veil,topVeil:r.topVeil,page:r.page}}
else{for(var q=0;q<D.pre.length;q++){var p=D.pre[q];link({href:p.href,type:"image/avif",imagesrcset:p.imageSrcSet,imagesizes:p.imageSizes,media:p.media})}b=dark&&D.night?D.night:D.day}
if(!b)return;s.wallDock="";s.wallTone=b.wallTone;s.wallVeil=b.veil;if(b.page)h.style.background=b.page;var t=b.tones,put=function(){for(var g in t){var l=document.querySelectorAll('[data-tone-group="'+g+'"]');for(var i=0;i<l.length;i++)if(l[i].dataset.tone!==t[g])l[i].dataset.tone=t[g]}if(b.navMix){var nl=document.querySelectorAll('[data-tone-group="nav"]');for(var k=0;k<nl.length;k++)nl[k].setAttribute("data-tone-mix","")}var d=document.querySelector(".desktop");if(d)d.dataset.wallTopVeil=b.topVeil;
var it=b.items;if(it){var leg=function(t,v){if(v){var q=v.split(":");if(t.dataset.tone!==q[0])t.dataset.tone=q[0];if(q[1])t.setAttribute("data-tone-mix","");else t.removeAttribute("data-tone-mix");if(q[2])t.style.setProperty("--leg-guard",q[2]);else t.style.removeProperty("--leg-guard")}else{t.removeAttribute("data-tone");t.removeAttribute("data-tone-mix");t.style.removeProperty("--leg-guard")}};
var shown=function(e){return!e.checkVisibility||e.checkVisibility()};for(var key in it){var p=key.split("|"),el=Array.prototype.filter.call(document.querySelectorAll("#top "+p[0]),shown)[+p[1]],v=it[key];if(!el)continue;
if(!p[2])leg(el,v);else if(p[2]==="dock"){if(v){var a=v.split(",");el.setAttribute("data-leg-split","");el.setAttribute("data-leg-apps",a[0]);el.setAttribute("data-leg-widgets",a[1]);el.setAttribute("data-leg-tray",a[2]);el.style.setProperty("--leg-x1",a[3]);el.style.setProperty("--leg-x2",a[4])}}
else{var g=el.querySelector(':scope > [data-g="'+p[2]+'"]');if(!g)continue;if(v)g.setAttribute("data-leg-part",p[2]);else g.removeAttribute("data-leg-part");leg(g,v)}}}};var m=new MutationObserver(function(){put();if("hydrated"in s)m.disconnect()});m.observe(h,{childList:true,subtree:true,attributes:true,attributeFilter:["data-hydrated"]});document.addEventListener("DOMContentLoaded",put);setTimeout(function(){m.disconnect()},10000)}catch(e){}})(${JSON.stringify(BOOT_DATA)})`;

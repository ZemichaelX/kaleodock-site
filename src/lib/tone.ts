/**
 * Round 25 (owner): text tone, done once for the whole site (docs/tone.md).
 *
 * A surface's tone is the data-tone attribute ("light": a light surface, dark ink; "dark": a
 * dark surface, light ink). The server HTML has every surface's tone; the head boot script
 * (heroBoot.ts) sets the ones that depend on the visitor before the first paint; after that,
 * writeTones() below is the only code that changes a data-tone attribute. It runs at one
 * moment: when a new wallpaper or Scene is more than half painted (lib/wallInk.ts,
 * HeroCustomWall, the /wallpapers header), and, under the same wallpaper, when the layout
 * moved what sits behind a measured element (heroLegibility's settle pass). Ink is never
 * picked here: CSS gives each tone its ink (src/app/tone.css).
 *
 * Groups: surfaces that change tone together carry data-tone-group, and are written as one.
 * - "page": the home page's root and back to top (the Scene's page tone)
 * - "nav": the nav and its phone menu
 * - "desk": the hero's desktop (the tone behind the Island; the Island and the hero card inherit it)
 * - "dock": the hero's dock zone (the dock, the Scene keys and the hint; the wallpaper's bottom strip)
 * Single elements measured against the wallpaper (heroLegibility.ts) are written one by one.
 *
 * No reads: attribute writes only, and only where the value changes.
 */
export type Tone = "light" | "dark";
export type ToneGroup = "page" | "nav" | "desk" | "dock";
/** A measured tone: mixed when the patch behind is part light, part dark (it gets the protection fill). */
/** guard: a mixed patch's own guard strength (heroLegibility.ts, guardFor), as --leg-guard (tone.css). */
export type ToneLeg = { tone: Tone; mixed: boolean; guard?: number };

/** The tone of a surface for an ink: light ink sits on a dark surface. */
export const toneForInk = (ink: "light" | "dark"): Tone => (ink === "light" ? "dark" : "light");

const current: Partial<Record<ToneGroup, Tone>> = {};
/** The nav over the hero: its own measured patch, when known (else the desk's tone). */
// First paint (24 Dec): the nav's patch the head script opened with for a saved pick (heroBoot.ts,
// window.__kdBoot.nav), until legibility measures it again: hydration never steps back to the desk.
let navLeg: ToneLeg | null = (() => {
  if (typeof window === "undefined") return null;
  const n = (window as unknown as { __kdBoot?: { nav?: [Tone, 0 | 1] | 0 } }).__kdBoot?.nav;
  return n ? { tone: n[0], mixed: !!n[1] } : null;
})();
/** A page's own measured top (the /wallpapers header's wallpaper), for its "measured" band. */
let navTop: Tone | null = null;
/**
 * Round 25c (owner): what is under the nav at the current scroll (lib/navBand.ts, an
 * IntersectionObserver on the line through the nav's middle): "measured" (the home hero, the
 * /wallpapers header: their measured patch), a band's own tone (a section, a header, a desk, the
 * closing band, the footer), or null (none: the page's own tone). Undefined until first seen:
 * the server's tone (and the boot script's) stands.
 */
export type NavBand = "measured" | Tone | null;
let navBand: NavBand | undefined;

/** The page root's tone (an attribute read, no layout). */
function pageTone(): Tone | undefined {
  if (current.page) return current.page;
  const t = typeof document === "undefined" ? undefined : document.querySelector<HTMLElement>(".experience")?.dataset.tone;
  return t === "light" || t === "dark" ? t : undefined;
}

/** The nav's tone from what is under it. */
function navResolve(): ToneLeg | null {
  if (navBand === undefined || navBand === "measured") {
    if (navTop) return { tone: navTop, mixed: false };
    const tone = navLeg?.tone ?? current.desk;
    return tone ? { tone, mixed: navLeg?.mixed ?? false } : null;
  }
  if (navBand) return { tone: navBand, mixed: false };
  const page = pageTone();
  return page ? { tone: page, mixed: false } : null;
}

function put(el: Element, leg: ToneLeg | null) {
  const h = el as HTMLElement;
  const guard = leg?.mixed && leg.guard ? String(leg.guard) : "";
  if (h.style.getPropertyValue("--leg-guard") !== guard) {
    if (guard) h.style.setProperty("--leg-guard", guard);
    else h.style.removeProperty("--leg-guard");
  }
  if (!leg) {
    if (h.hasAttribute("data-tone")) h.removeAttribute("data-tone");
    if (h.hasAttribute("data-tone-mix")) h.removeAttribute("data-tone-mix");
    return;
  }
  if (h.dataset.tone !== leg.tone) h.dataset.tone = leg.tone;
  if (h.hasAttribute("data-tone-mix") !== leg.mixed) h.toggleAttribute("data-tone-mix", leg.mixed);
}

function putGroup(group: ToneGroup, leg: ToneLeg) {
  current[group] = leg.tone;
  if (typeof document === "undefined") return;
  document.querySelectorAll(`[data-tone-group="${group}"]`).forEach((el) => put(el, leg));
  // The dock zone's tone also keys the dock's glass tint (html[data-wall-tone], globals.css "Round 9 (tone)").
  if (group === "dock") {
    const html = document.documentElement;
    if (html.dataset.wallTone !== leg.tone) html.dataset.wallTone = leg.tone;
  }
}

/**
 * The one writer. Each key is optional: only what changes at this moment is passed.
 * - groups: a tone for a group (see above)
 * - nav: the nav's own measured patch over the hero (null: none, it follows the desk)
 * - items: single measured elements (null removes the element's own tone: it inherits again)
 */
export function writeTones(w: { page?: Tone; desk?: Tone; dock?: Tone; nav?: ToneLeg | null; navTone?: Tone; navBand?: NavBand; navGuard?: "strong" | null; items?: [Element, ToneLeg | null][] }) {
  if (w.page) putGroup("page", { tone: w.page, mixed: false });
  if (w.desk) putGroup("desk", { tone: w.desk, mixed: false });
  if (w.dock) putGroup("dock", { tone: w.dock, mixed: false });
  if (w.items) for (const [el, leg] of w.items) if (el.isConnected) put(el, leg);
  // The nav (round 25c): the tone of what is under it. Over a "measured" band, a page's own
  // measured top (the /wallpapers header) or, on home, its measured patch over the hero, else the
  // tone behind the Island; over any other band, that band's tone; over none, the page's.
  if (w.nav !== undefined) navLeg = w.nav;
  if (w.navTone) navTop = w.navTone;
  if (w.navBand !== undefined) navBand = w.navBand;
  // Round 1R: the nav's stronger guard over a "mixed-dark" band (lib/navBand.ts, tone.css), written
  // in the same frame as its tone.
  if (w.navGuard !== undefined && typeof document !== "undefined") {
    document.querySelectorAll<HTMLElement>(".topnav").forEach((el) => {
      if (w.navGuard) {
        if (el.dataset.guard !== w.navGuard) el.dataset.guard = w.navGuard;
      } else if (el.hasAttribute("data-guard")) el.removeAttribute("data-guard");
    });
  }
  if (w.nav !== undefined || w.desk || w.navTone || w.navBand !== undefined || w.page) {
    const leg = navResolve();
    if (leg) putGroup("nav", leg);
  }
}

/** A group's tone as last written (a surface that mounts later, the phone menu, starts from it). */
export function toneOf(group: ToneGroup): Tone | undefined {
  return current[group];
}

/**
 * A page's surfaces mounted: the groups' tones are what the server HTML (and the boot script)
 * put on them, read once from the DOM so a surface that mounts later matches. No writes.
 */
export function adoptTones() {
  if (typeof document === "undefined") return;
  for (const g of ["page", "nav", "desk", "dock"] as ToneGroup[]) {
    const t = document.querySelector<HTMLElement>(`[data-tone-group="${g}"]`)?.dataset.tone;
    if (t === "light" || t === "dark") current[g] = t;
    else delete current[g];
  }
}

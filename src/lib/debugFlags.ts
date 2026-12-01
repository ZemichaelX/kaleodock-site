/**
 * Debug switches, read once from the URL. Kept in production: they are
 * harmless and useful for support ("does it work with ?safe=1?").
 *
 *   ?norefract=1  no SVG displacement backdrop on the dock (CSS blur glass)
 *   ?nolenis=1    no Lenis smooth scrolling (native scrolling)
 *   ?noart=1      no canvas paintings in the hero windows (flat colour)
 *   ?nogl=1       no WebGL wallpaper (CSS wallpaper and CSS glass)
 *   ?safe=1       all of the above
 *
 * Only client-side behaviour changes, so server HTML stays the same.
 */

export type DebugFlag = "norefract" | "nolenis" | "noart" | "nogl";
const ALL: DebugFlag[] = ["norefract", "nolenis", "noart", "nogl"];

let flags: Set<DebugFlag> | null = null;

function on(q: URLSearchParams, k: string) {
  if (!q.has(k)) return false;
  const v = q.get(k);
  return v !== "0" && v !== "false";
}

function read(): Set<DebugFlag> {
  if (flags) return flags;
  flags = new Set();
  if (typeof window === "undefined") return flags;
  try {
    const q = new URLSearchParams(window.location.search);
    if (on(q, "safe")) ALL.forEach((f) => flags!.add(f));
    for (const f of ALL) if (on(q, f)) flags.add(f);
  } catch {
    // no URL access: no flags
  }
  if (flags.size) console.info(`[kaleo] debug switches on: ${[...flags].join(", ")}`);
  return flags;
}

export function debugFlag(f: DebugFlag): boolean {
  if (typeof window === "undefined") return false;
  return read().has(f);
}

import { useSyncExternalStore } from "react";

/**
 * Capture mode for social recording (round 13): `?capture=1` (or `?capture`)
 * hides the top nav, the hero card and anything marked data-capture-hide, and
 * the hero desk fills the viewport, still fully live (Scenes, dock, Island,
 * Edit, the glass switcher, Alt + 0 to 7). Never on by default, no own route.
 *
 * An inline script in the root layout sets html[data-capture] before the first
 * paint, so nothing flashes and the CSS (globals.css) applies from frame one.
 */
export const CAPTURE_SCRIPT =
  "try{var q=new URLSearchParams(location.search);if(q.has('capture')&&!/^(0|false)$/.test(q.get('capture')||''))document.documentElement.setAttribute('data-capture','')}catch(e){}";

const read = () => document.documentElement.hasAttribute("data-capture");
const noop = () => () => {};

/** True in capture mode (false on the server and while hydrating). */
export function useCapture(): boolean {
  return useSyncExternalStore(noop, read, () => false);
}

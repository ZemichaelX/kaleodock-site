/**
 * Sets html[data-capture] for ?capture=1 (or ?capture) before the first paint.
 * Inlined by the root layout (a server component), so it lives apart from the
 * client hook in capture.ts.
 */
export const CAPTURE_SCRIPT =
  "try{var q=new URLSearchParams(location.search);if(q.has('capture')&&!/^(0|false)$/.test(q.get('capture')||''))document.documentElement.setAttribute('data-capture','')}catch(e){}";

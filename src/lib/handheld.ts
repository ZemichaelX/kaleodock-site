/**
 * KD-156 (24 Dec): phones and tablets can't run Kaleo Dock, so /download and /thanks never start
 * the Windows installer there. This runs in <head> before the first paint and marks <html> with
 * data-handheld on Android, iPhone, iPod and iPad (iPadOS calls itself a Mac, but has touch), so
 * CSS shows the right half of those pages with no flash. A Windows tablet runs Windows: it is a PC.
 * Without JavaScript nothing is marked and the PC version shows.
 */
export const HANDHELD_SCRIPT = `(function(){try{var n=navigator,u=n.userAgent||"",m=(n.userAgentData&&n.userAgentData.mobile)||/Android|iPhone|iPad|iPod|Mobile/i.test(u)||(/Macintosh/.test(u)&&n.maxTouchPoints>1);if(m&&!/Windows/.test(u))document.documentElement.setAttribute("data-handheld","")}catch(e){}})();`;

/** True on a phone or tablet (read from the mark the head script set). */
export const isHandheld = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-handheld");

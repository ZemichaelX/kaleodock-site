/**
 * KD-467: whether the visitor's system writes the time in 12 hours, read in <head> before the first
 * paint and marked on <html> as data-h12, so the real-time clock tiles take their 12-hour width
 * (room for " PM") from the first frame and nothing moves when the time appears. The same test as
 * systemUses12h in lib/state.tsx. Without JavaScript nothing is marked (and no real time is shown).
 */
export const H12_SCRIPT = `(function(){try{var o=new Intl.DateTimeFormat(undefined,{hour:"numeric"}).resolvedOptions();var h=o.hourCycle?(o.hourCycle==="h12"||o.hourCycle==="h11"):!!o.hour12;if(h)document.documentElement.setAttribute("data-h12","")}catch(e){}})();`;

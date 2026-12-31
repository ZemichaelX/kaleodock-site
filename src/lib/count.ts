import { MAX_EVENTS, OUTSIDE, pageName, slugOf, type CountBody, type CountedEvent, type EventName, type EventProps, type Source } from "@/lib/countEvents";

/**
 * Counting visits and what happens in them (30 Dec, owner). Only on kaleodock.com, never in the app.
 *
 * - A visit is a random number in this module's memory: no cookie, no storage. A reload, a new tab
 *   or the way back from the checkout is a new visit.
 * - The page talks to our own server only (/api/count), which passes the events on to Amplitude in
 *   the EU, without the IP address. Nothing of Amplitude's is loaded here.
 * - Do Not Track or Global Privacy Control: nothing is counted.
 * - On only in a build that has AMPLITUDE_API_KEY (next.config.ts); without it every call is empty.
 * - Calls push to a list and return. Sending waits for a quiet moment, and a failed send is dropped:
 *   nothing on the page ever waits for it.
 */
const ON = process.env.NEXT_PUBLIC_COUNT === "1";
const EVERY_MS = 5_000;
/** One visit can't send more than this, whatever happens on the page. */
const VISIT_MAX = 300;

type Queued = Omit<CountedEvent, "ago"> & { at: number };
let visit = "";
let startedAt = 0;
let seq = 0;
const queue: Queued[] = [];
let timer: number | undefined;
let meta: Pick<CountBody, "source" | "device" | "windows"> | null = null;
let triedScene = false;
let lastInput: "key" | "click" = "click";
let lastPlace = "page";
let section = "page";
let lookForSections = () => {};
let shownMs = 0;
let shownSince = 0;

const REFS: Record<string, Source> = { twitter: "x", ig: "instagram", yt: "youtube", ph: "producthunt" };
const HOSTS: [RegExp, Source][] = [
  [/(^|\.)(x\.com|t\.co|twitter\.com)$/, "x"],
  [/(^|\.)threads\.(com|net)$/, "threads"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(reddit\.com|redd\.it)$/, "reddit"],
  [/(^|\.)producthunt\.com$/, "producthunt"],
  [/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|search\.brave\.com)$/, "search"],
];
const NAMED: Source[] = ["x", "threads", "instagram", "tiktok", "youtube", "reddit", "producthunt", "app"];

function sourceOfVisit(): Source {
  const q = new URLSearchParams(window.location.search);
  const ref = (q.get("ref") || q.get("utm_source") || "").trim().toLowerCase();
  if (ref) return NAMED.find((s) => s === ref) ?? REFS[ref] ?? "other";
  let host = "";
  try {
    host = document.referrer ? new URL(document.referrer).hostname : "";
  } catch {
    // Not an address: no referrer.
  }
  if (!host || host === window.location.hostname) return "direct";
  return HOSTS.find(([re]) => re.test(host))?.[1] ?? "other";
}

/** What the visitor's browser asks for, or a script driving it (our own checks set __kdCount). */
function refused(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (n.globalPrivacyControl === true || n.doNotTrack === "1") return true;
  return n.webdriver === true && !(window as { __kdCount?: boolean }).__kdCount;
}

/** Count one thing. Empty until the visit has started, and always where counting is off. */
export function count(n: EventName, v: EventProps = {}) {
  if (!ON || !visit || seq >= VISIT_MAX) return;
  queue.push({ n, p: pageName(window.location.pathname), at: Date.now(), seq: seq++, v });
  if (timer === undefined) timer = window.setTimeout(flush, EVERY_MS);
}

/** A page of the site is on screen: the first one, or one reached by a link. */
export function countPage() {
  section = "page";
  count("Page Viewed");
  lookForSections();
}

/** The place of the last click ("hero", "pricing", "menu"), for events that come from one. */
export const placeNow = () => lastPlace;
export const triedNow = () => (triedScene ? "yes" : "no");

/** This visit's number, for the order it may lead to (checkout.ts); null when it isn't counted. */
export const visitForOrder = () => (ON && visit ? visit : null);

export function countScene(scene: string) {
  if (!ON) return;
  triedScene = true;
  count("Scene Switched", { scene, how: lastInput, place: lastInput === "key" ? section : lastPlace });
}

function flush(leaving = false) {
  window.clearTimeout(timer);
  timer = undefined;
  if (!meta) return;
  const now = Date.now();
  while (queue.length) {
    const events = queue.splice(0, MAX_EVENTS).map(({ at, ...e }) => ({ ...e, ago: Math.max(0, now - at) }));
    const body = JSON.stringify({ visit, start: startedAt, ...meta, events } satisfies CountBody);
    if (leaving && navigator.sendBeacon?.("/api/count", body)) continue;
    // Same-origin, not "omit": a preview is behind Vercel's login, which needs its own cookie. The live site has none.
    fetch("/api/count", { method: "POST", body, keepalive: true, credentials: "same-origin" }).catch(() => {});
  }
}

function placeOf(el: Element): string {
  if (el.closest("footer")) return "footer";
  if (el.closest("[data-band]")) return "closing";
  const s = el.closest("section[id]");
  if (s) return s.id === "top" ? "hero" : slugOf(s.id, 24) || "page";
  return el.closest("nav, header") ? "menu" : "page";
}

function linkTarget(a: HTMLAnchorElement): string | null {
  if (a.protocol === "mailto:") return "email";
  if (a.protocol !== "https:" && a.protocol !== "http:") return null;
  if (a.host === window.location.host) return a.pathname === window.location.pathname && a.hash ? "here" : pageName(a.pathname);
  return OUTSIDE.find((h) => a.hostname === h || a.hostname.endsWith(`.${h}`)) ?? "other";
}

/** Starts the visit and listens for what no component reports itself. Returns the way to stop. */
export function startCounting(): () => void {
  // /thanks is the way back from the checkout: the sale itself is counted by our server.
  if (!ON || visit || refused() || window.location.pathname.startsWith("/thanks") || new URLSearchParams(window.location.search).has("capture")) return () => {};
  visit = crypto.randomUUID();
  startedAt = Date.now();
  shownSince = document.hidden ? 0 : startedAt;
  const w = window.innerWidth;
  const handheld = document.documentElement.hasAttribute("data-handheld");
  meta = { source: sourceOfVisit(), device: !handheld ? "desktop" : w < 768 ? "phone" : "tablet", windows: /Windows NT/.test(navigator.userAgent) ? "yes" : "no" };

  const onKey = () => {
    lastInput = "key";
  };
  const onDown = () => {
    lastInput = "click";
  };
  const onClick = (e: MouseEvent) => {
    const el = e.target instanceof Element ? e.target : null;
    if (!el) return;
    lastPlace = placeOf(el);
    const q = el.closest<HTMLElement>("[data-count-question]");
    if (q && q.getAttribute("aria-expanded") === "false") count("Question Opened", { question: slugOf(q.dataset.countQuestion ?? "") });
    const a = el.closest<HTMLAnchorElement>("a[href]");
    if (a?.hasAttribute("download")) return count("Download Started", { place: lastPlace, tried_scene: triedNow() });
    const to = a && linkTarget(a);
    if (to) count("Link Clicked", { to, place: lastPlace });
  };

  // Sections: the one across the middle of the screen. The first time, it's counted.
  const reached = new Set<string>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const id = slugOf(e.target.id, 24);
        if (!id) continue;
        section = id;
        const key = `${window.location.pathname}#${id}`;
        if (reached.has(key)) continue;
        reached.add(key);
        count("Section Reached", { section: id });
      }
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  // Sections mount late on the home page (DeferredSection.tsx): looked for while someone scrolls,
  // at most every 400 ms, without reading any layout.
  const seen = new WeakSet<Element>();
  const scan = () =>
    document.querySelectorAll("section[id]").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      io.observe(el);
    });
  let scanning: number | undefined;
  const onScroll = () => {
    scanning ??= window.setTimeout(() => {
      scanning = undefined;
      scan();
    }, 400);
  };
  lookForSections = scan;

  const onVisible = () => {
    if (document.hidden) {
      if (shownSince) shownMs += Date.now() - shownSince;
      shownSince = 0;
      flush(true);
    } else shownSince ||= Date.now();
  };
  const onHide = () => {
    if (shownSince) shownMs += Date.now() - shownSince;
    shownSince = 0;
    count("Visit Ended", { seconds: Math.min(86_400, Math.round(shownMs / 1000)), section });
    flush(true);
  };

  window.addEventListener("keydown", onKey, { capture: true, passive: true });
  window.addEventListener("pointerdown", onDown, { capture: true, passive: true });
  document.addEventListener("click", onClick, { capture: true, passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("pagehide", onHide);
  return () => {
    window.removeEventListener("keydown", onKey, { capture: true });
    window.removeEventListener("pointerdown", onDown, { capture: true });
    document.removeEventListener("click", onClick, { capture: true });
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("pagehide", onHide);
    window.clearTimeout(scanning);
    io.disconnect();
    lookForSections = () => {};
    visit = "";
  };
}


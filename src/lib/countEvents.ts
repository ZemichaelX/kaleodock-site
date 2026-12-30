/**
 * What the site counts (30 Dec, owner: Amplitude on the site, never in the app). The one list: the
 * browser sends only these events, and the server (app/api/count) drops everything that isn't here.
 * No free text anywhere: every value is a known word, a slug of our own content or a number.
 * The app has no telemetry; nothing in this file is about it.
 */

export const SOURCES = ["x", "threads", "instagram", "tiktok", "youtube", "reddit", "producthunt", "search", "app", "other", "direct"] as const;
export type Source = (typeof SOURCES)[number];

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slug = (max: number) => (v: unknown) => typeof v === "string" && v.length <= max && SLUG.test(v);
const oneOf = (...list: string[]) => (v: unknown) => typeof v === "string" && list.includes(v);
const whole = (max: number) => (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;
const yesNo = oneOf("yes", "no");

const PAGES = ["/", "/widgets", "/wallpapers", "/download", "/docs", "/changelog", "/roadmap", "/privacy", "/terms", "/refund"];
/** A page of ours; anything else (a 404, a made-up address) is "other", so no typed address is kept. */
export function pageName(path: string): string {
  const p = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return PAGES.includes(p) || /^\/docs\/[a-z0-9-]{1,40}$/.test(p) ? p : "other";
}
const page = (v: unknown) => typeof v === "string" && (v === "other" || pageName(v) === v);
/** Where a link leads: one of our pages, "email", or an outside site we link to by name. */
export const OUTSIDE = ["x.com", "threads.com", "instagram.com", "tiktok.com", "youtube.com", "github.com", "paddle.com", "paddle.net", "microsoft.com"];
const target = (v: unknown) => page(v) || oneOf("email", "here", ...OUTSIDE)(v);
const place = slug(24);
const wallpaper = (v: unknown) => typeof v === "string" && /^[a-z0-9-]{1,24}\/[a-z0-9-]{1,40}$/.test(v);

type Check = (v: unknown) => boolean;
export const EVENTS = {
  "Page Viewed": {},
  "Section Reached": { section: place },
  "Link Clicked": { to: target, place },
  "Question Opened": { question: slug(60) },
  "Scene Switched": { scene: slug(16), how: oneOf("key", "click"), place },
  "Edit Opened": { place },
  "Wallpaper Picked": { wallpaper, place },
  "Widget Category Opened": { category: slug(40) },
  "Widget Opened": { widget: slug(60) },
  "Widget Requested": {},
  "Signup Submitted": { place, tried_scene: yesNo },
  "Signup Failed": { reason: oneOf("empty", "invalid", "refused") },
  "PC Link Sent": {},
  "Download Started": { place, tried_scene: yesNo },
  "Download Failed": {},
  "Checkout Opened": { place, tried_scene: yesNo },
  "Checkout Failed": { reason: oneOf("timeout", "blocked", "closed") },
  "Visit Ended": { seconds: whole(86_400), section: place },
} satisfies Record<string, Record<string, Check>>;
export type EventName = keyof typeof EVENTS;
export type EventProps = Record<string, string | number>;

/** One event as the browser sends it: its name, its page, when (ms before sending) and its own values. */
export type CountedEvent = { n: EventName; p: string; ago: number; seq: number; v?: EventProps };
/** One group of events. `start` is when the visit began, by the visitor's clock: the same in every group. */
export type CountBody = { visit: string; start: number; source: Source; device: "desktop" | "tablet" | "phone"; windows: "yes" | "no"; events: CountedEvent[] };

export const MAX_EVENTS = 10;
export const VISIT = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** The body if all of it is known; values that aren't on the list go, with their event. */
export function parseCount(raw: unknown): CountBody | null {
  const b = raw as Partial<CountBody> | null;
  if (!b || typeof b !== "object") return null;
  if (typeof b.visit !== "string" || !VISIT.test(b.visit)) return null;
  if (!whole(9e12)(b.start) || !oneOf(...SOURCES)(b.source) || !oneOf("desktop", "tablet", "phone")(b.device) || !yesNo(b.windows)) return null;
  if (!Array.isArray(b.events)) return null;
  const events: CountedEvent[] = [];
  for (const e of b.events.slice(0, MAX_EVENTS) as Partial<CountedEvent>[]) {
    if (!e || typeof e !== "object" || typeof e.n !== "string" || !Object.hasOwn(EVENTS, e.n)) continue;
    if (!page(e.p) || !whole(86_400_000)(e.ago) || !whole(1000)(e.seq)) continue;
    const checks = EVENTS[e.n] as Record<string, Check>;
    const values = (e.v && typeof e.v === "object" ? e.v : {}) as Record<string, unknown>;
    // Exactly its own values: one too many, one missing or one unknown, and the event isn't counted.
    const names = Object.keys(checks);
    if (Object.keys(values).length !== names.length || !names.every((k) => Object.hasOwn(values, k) && checks[k](values[k]))) continue;
    events.push({ n: e.n, p: e.p as string, ago: e.ago as number, seq: e.seq as number, v: values as EventProps });
  }
  return { visit: b.visit, start: b.start as number, source: b.source as Source, device: b.device as CountBody["device"], windows: b.windows as "yes" | "no", events };
}

/** Our own words as a slug: "Is it safe with anti-cheat?" is "is-it-safe-with-anti-cheat". */
export function slugOf(text: string, max = 60): string {
  return text
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, max)
    .replace(/^-+|-+$/g, "");
}

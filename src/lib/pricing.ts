/**
 * The price, in one place (round 24, owner). $6.99 is the launch price. Round 25c (owner,
 * 12 Dec): the site never mentions a later price; the line is "$6.99 launch price. One
 * payment." everywhere. Launch check (owner): the regular price takes over on its own,
 * LAUNCH_WINDOW_DAYS after LAUNCH_AT (priceKindAt, below); nothing is switched by hand.
 */
export const LAUNCH_PRICE = 6.99;
export const REGULAR_PRICE = 9.99;

const usd = (n: number) => `$${n.toFixed(2)}`;

/** "$6.99" */
export const LAUNCH_PRICE_TEXT = usd(LAUNCH_PRICE);
/** "$9.99" */
export const REGULAR_PRICE_TEXT = usd(REGULAR_PRICE);
/** "$6.99 launch price. One payment.": the price in one line, everywhere (a full sentence pair, with its stops). */
export const PRICE_LINE = `${LAUNCH_PRICE_TEXT} launch price. One payment.`;

/**
 * Round 31 (owner): the 7-day free trial as a way in. The chip in the hero's row ("7-day free
 * trial", before and after launch) and the line under every Download free button.
 */
export const TRIAL_CHIP = "7-day free trial";
export const TRIAL_LINE = "7 days, every feature, no card.";

/**
 * When the launch price starts: LAUNCH_AT, a UTC time in ISO 8601 with its zone, e.g.
 * "2027-01-12T15:00:00Z", set in Vercel at launch (Production). next.config.ts bakes it into the
 * build for the browser too, so the page and the server read the same moment. Unset (before
 * launch): the launch price, with no end.
 */
export const LAUNCH_WINDOW_DAYS = 14;
const DAY_MS = 86_400_000;

/**
 * KD-209 (round 1Z): only ISO 8601 with a time and its zone, e.g. 2027-01-12T15:00:00Z or
 * 2027-01-12T16:00:00+01:00. "12.01.2027 15:00Z" ended in a zone and parsed, as 1 December.
 */
const ISO_WITH_ZONE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;
/** How far ahead LAUNCH_AT may lie when a launched build is made (a wrong year kept $6.99 for a year). */
export const LAUNCH_AT_MAX_AHEAD_DAYS = 60;
/**
 * KD-268 (round 2E): the earliest launch moment the guard takes. A fixed date, not "today", so builds
 * after launch still pass; anything before it is a wrong year or month (2026-01-12 for 2027-01-12),
 * which would show the regular price from the first second.
 */
export const LAUNCH_AT_EARLIEST = "2026-12-25T00:00:00Z";

/** LAUNCH_AT as epoch ms, or null when unset. A value that isn't ISO 8601 with its zone is null too (the launch guard refuses it in production). */
export function launchAtMs(raw: string | undefined = process.env.LAUNCH_AT): number | null {
  if (!raw || !ISO_WITH_ZONE.test(raw.trim())) return null;
  const v = raw.trim();
  // 2027-02-30 passes the pattern; only a day the calendar has counts.
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  if (new Date(Date.UTC(y, m - 1, d)).getUTCDate() !== d) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : null;
}

/**
 * KD-209 (round 1Z): what is wrong with LAUNCH_AT for a launched production build, or null. It must be
 * ISO 8601 with a time and its zone, and no more than 60 days after the build. Later builds (after
 * launch) have it in the past, which is right.
 */
export function launchAtProblem(raw: string | undefined, now = Date.now()): string | null {
  if (!raw?.trim()) return "LAUNCH_AT isn't set";
  const t = launchAtMs(raw);
  if (t === null) return `LAUNCH_AT "${raw.trim()}" isn't a time in ISO 8601 with its zone, like 2027-01-12T18:00:00+03:00`;
  if (t < Date.parse(LAUNCH_AT_EARLIEST)) return `LAUNCH_AT "${raw.trim()}" (${launchAtInWords(t)}) is before 25 December 2026, 00:00 UTC: check the year and the month`;
  if (t - now > LAUNCH_AT_MAX_AHEAD_DAYS * DAY_MS) return `LAUNCH_AT "${raw.trim()}" (${launchAtInWords(t)}) is more than ${LAUNCH_AT_MAX_AHEAD_DAYS} days after today: check the year and the month`;
  return null;
}

/**
 * KD-268 (round 2E): a launch moment in UTC and in Nairobi time, so a wrong zone shows at once:
 * "Tuesday 12 January 2027, 15:00 UTC, which is 18:00 in Nairobi".
 */
export function launchAtInWords(t: number): string {
  const f = (timeZone: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone, ...o }).format(t);
  const day = { weekday: "long", day: "numeric", month: "long", year: "numeric" } as const;
  const hm = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const;
  const utcDay = f("UTC", day);
  const nbiDay = f("Africa/Nairobi", day);
  return `${utcDay}, ${f("UTC", hm)} UTC, which is ${nbiDay === utcDay ? "" : `${nbiDay}, `}${f("Africa/Nairobi", hm)} in Nairobi`;
}

/** The moment the regular price applies: LAUNCH_AT plus the launch window, or null before launch. */
export function priceSwitchAtMs(launchAt: number | null = launchAtMs()): number | null {
  return launchAt === null ? null : launchAt + LAUNCH_WINDOW_DAYS * DAY_MS;
}

/**
 * Which price applies at `now`: the one function the page, the metadata and the checkout read
 * (src/lib/server/price.ts, /api/checkout/price, PriceProvider), so the price shown and the price
 * charged can't disagree.
 */
export function priceKindAt(now: number, switchAt: number | null = priceSwitchAtMs()): "launch" | "regular" {
  return switchAt !== null && now >= switchAt ? "regular" : "launch";
}

export type PriceState = {
  kind: "launch" | "regular";
  /** "$6.99" or "$9.99" */
  amountText: string;
  /** The label inside the Get the app button's price chip. */
  chipLabel: string;
  /** The one line about the price (pricing card, FAQ, closing band, metadata), with its stops. */
  line: string;
};

export const LAUNCH_STATE: PriceState = { kind: "launch", amountText: LAUNCH_PRICE_TEXT, chipLabel: "Launch price", line: PRICE_LINE };
export const REGULAR_STATE: PriceState = { kind: "regular", amountText: REGULAR_PRICE_TEXT, chipLabel: "One payment", line: `${REGULAR_PRICE_TEXT}, one payment.` };

export function priceState(kind: "launch" | "regular"): PriceState {
  return kind === "regular" ? REGULAR_STATE : LAUNCH_STATE;
}

/** The price that applies at `now` (default: this moment). */
export function priceAt(now: number = Date.now()): PriceState {
  return priceState(priceKindAt(now));
}

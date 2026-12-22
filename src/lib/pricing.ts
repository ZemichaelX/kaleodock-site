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

/** LAUNCH_AT as epoch ms, or null when unset. A value without a zone or that doesn't parse is null too (the launch guard refuses it in production). */
export function launchAtMs(raw: string | undefined = process.env.LAUNCH_AT): number | null {
  if (!raw || !/(Z|[+-]\d{2}:\d{2})$/.test(raw.trim())) return null;
  const t = Date.parse(raw.trim());
  return Number.isFinite(t) ? t : null;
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

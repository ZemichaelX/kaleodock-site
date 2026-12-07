/**
 * The price, in one place. $6.99 is the launch price for the first 14 days
 * after launch; $9.99 is the regular price after that. The regular price has
 * never been charged, so it is never shown struck through, and there is no
 * countdown: the words say the window.
 */
export const LAUNCH_PRICE = 6.99;
export const REGULAR_PRICE = 9.99;
/** How long the launch price lasts, in days after launch. */
export const LAUNCH_WINDOW_DAYS = 14;

const usd = (n: number) => `$${n.toFixed(2)}`;

/** "$6.99" */
export const LAUNCH_PRICE_TEXT = usd(LAUNCH_PRICE);
/** "$9.99" */
export const REGULAR_PRICE_TEXT = usd(REGULAR_PRICE);
/** "for the first 14 days after launch, then $9.99": the line under a big "$6.99". */
export const LAUNCH_WINDOW_TEXT = `for the first ${LAUNCH_WINDOW_DAYS} days after launch, then ${REGULAR_PRICE_TEXT}`;
/** "$6.99 for the first 14 days after launch, then $9.99": the price in one line, everywhere. */
export const PRICE_LINE = `${LAUNCH_PRICE_TEXT} ${LAUNCH_WINDOW_TEXT}`;

/* ---------- The price right now (checkout round) ----------
 * One function decides which price applies, from LAUNCH_DATE (src/lib/launch.ts):
 *   before launch (no date, or before it): the launch price, with the pre-launch line;
 *   launch day and the next LAUNCH_WINDOW_DAYS - 1 days: the launch price, "Launch price until <date>";
 *   after that: the regular price.
 * The server calls it for the page and for the checkout (/api/checkout/price), so the
 * price shown and the price charged come from the same place and can't disagree.
 */
export type PricePhase = "prelaunch" | "launch" | "regular";
export type PriceState = {
  phase: PricePhase;
  kind: "launch" | "regular";
  /** "$6.99" or "$9.99" */
  amountText: string;
  /** The label inside the Buy button's price chip. */
  chipLabel: string;
  /** The one line under the price (pricing card, FAQ, metadata). */
  line: string;
  /** The last day of the launch price (inclusive), "YYYY-MM-DD", once there is a launch date. */
  launchUntil: string | null;
};

const DAY = 86_400_000;

/** "21 December 2026", for a "YYYY-MM-DD" day. */
export function formatDay(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function priceState(now: Date, launchDate: string | null): PriceState {
  if (!launchDate) return { phase: "prelaunch", kind: "launch", amountText: LAUNCH_PRICE_TEXT, chipLabel: "Launch price", line: PRICE_LINE, launchUntil: null };
  const start = Date.parse(`${launchDate}T00:00:00Z`);
  const end = start + LAUNCH_WINDOW_DAYS * DAY; // the first moment of the regular price
  const until = new Date(end - DAY).toISOString().slice(0, 10);
  const t = now.getTime();
  if (t < start) return { phase: "prelaunch", kind: "launch", amountText: LAUNCH_PRICE_TEXT, chipLabel: "Launch price", line: PRICE_LINE, launchUntil: until };
  if (t < end)
    return {
      phase: "launch",
      kind: "launch",
      amountText: LAUNCH_PRICE_TEXT,
      chipLabel: "Launch price",
      line: `Launch price until ${formatDay(until)}, then ${REGULAR_PRICE_TEXT}`,
      launchUntil: until,
    };
  return { phase: "regular", kind: "regular", amountText: REGULAR_PRICE_TEXT, chipLabel: "One payment", line: `${REGULAR_PRICE_TEXT}, one payment`, launchUntil: until };
}

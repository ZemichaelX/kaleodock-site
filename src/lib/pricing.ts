/**
 * The price, in one place (round 24, owner). $6.99 is the launch price; it goes up
 * to $9.99 later, when the owner switches PRICE_KIND to "regular". The regular
 * price has never been charged, so it is never shown struck through, and there is
 * no countdown and no date anywhere: the words say it.
 */
export const LAUNCH_PRICE = 6.99;
export const REGULAR_PRICE = 9.99;

const usd = (n: number) => `$${n.toFixed(2)}`;

/** "$6.99" */
export const LAUNCH_PRICE_TEXT = usd(LAUNCH_PRICE);
/** "$9.99" */
export const REGULAR_PRICE_TEXT = usd(REGULAR_PRICE);
/** "$6.99 launch price. Goes up to $9.99 later.": the price in one line, everywhere (a full sentence pair, with its stops). */
export const PRICE_LINE = `${LAUNCH_PRICE_TEXT} launch price. Goes up to ${REGULAR_PRICE_TEXT} later.`;

/**
 * Which price applies: the launch price until the owner raises it. Both the page and the
 * checkout read it (src/lib/server/price.ts, /api/checkout/price), so the price shown and
 * the price charged can't disagree.
 */
export const PRICE_KIND: "launch" | "regular" = "launch";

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

export function priceState(kind: "launch" | "regular" = PRICE_KIND): PriceState {
  return kind === "regular" ? REGULAR_STATE : LAUNCH_STATE;
}

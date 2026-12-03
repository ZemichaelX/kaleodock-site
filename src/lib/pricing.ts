/**
 * The price, in one place. $6.99 is the launch price; $12.99 is the regular
 * price after launch. The regular price has never been charged, so it is never
 * shown struck through: it appears only as "$12.99 after launch".
 */
export const LAUNCH_PRICE = 6.99;
export const REGULAR_PRICE = 12.99;

const usd = (n: number) => `$${n.toFixed(2)}`;

/** "$6.99" */
export const LAUNCH_PRICE_TEXT = usd(LAUNCH_PRICE);
/** "$12.99" */
export const REGULAR_PRICE_TEXT = usd(REGULAR_PRICE);
/** "$12.99 after launch" */
export const AFTER_LAUNCH_TEXT = `${REGULAR_PRICE_TEXT} after launch`;

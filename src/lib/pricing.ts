/**
 * The price, in one place. $6.99 is the launch price for the first 14 days
 * after launch; $12.99 is the regular price after that. The regular price has
 * never been charged, so it is never shown struck through, and there is no
 * countdown: the words say the window.
 */
export const LAUNCH_PRICE = 6.99;
export const REGULAR_PRICE = 12.99;
/** How long the launch price lasts, in days after launch. */
export const LAUNCH_WINDOW_DAYS = 14;

const usd = (n: number) => `$${n.toFixed(2)}`;

/** "$6.99" */
export const LAUNCH_PRICE_TEXT = usd(LAUNCH_PRICE);
/** "$12.99" */
export const REGULAR_PRICE_TEXT = usd(REGULAR_PRICE);
/** "for the first 14 days after launch, then $12.99": the line under a big "$6.99". */
export const LAUNCH_WINDOW_TEXT = `for the first ${LAUNCH_WINDOW_DAYS} days after launch, then ${REGULAR_PRICE_TEXT}`;
/** "$6.99 for the first 14 days after launch, then $12.99": the price in one line, everywhere. */
export const PRICE_LINE = `${LAUNCH_PRICE_TEXT} ${LAUNCH_WINDOW_TEXT}`;

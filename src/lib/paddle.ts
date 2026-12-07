/**
 * Paddle Billing, in one place (checkout round). These IDs are public by design:
 * client-side tokens are made for the browser and price IDs appear in every
 * checkout. Secrets (the webhook secret, the API key) live only in Vercel.
 *
 * Production uses the live account; previews and local builds use the sandbox.
 * The deployment comes from Vercel's VERCEL_ENV, baked in at build time
 * (next.config.ts), so the browser and the server always pick the same account.
 */

export type DeployEnv = "production" | "preview" | "development";
export type PaddleMode = "live" | "sandbox";
export type PriceKind = "launch" | "regular";

const raw = process.env.NEXT_PUBLIC_KD_DEPLOY_ENV;
/** This build's deployment: production, preview, or development (local). */
export const DEPLOY_ENV: DeployEnv = raw === "production" || raw === "preview" ? raw : "development";
export const IS_PRODUCTION = DEPLOY_ENV === "production";

export const PADDLE = {
  live: {
    environment: "production" as const,
    token: "live_a244abee2879a4fed8a981d8b65",
    api: "https://api.paddle.com",
    prices: {
      /** Launch Price, $6.99, one-time, tax-inclusive, max quantity 1 */
      launch: "pri_01m97qex2q8ksd43wfr8czesde",
      /** Regular Price, $9.99, one-time, tax-inclusive, max quantity 1 */
      regular: "pri_01m97qhv2nnkcb9phvb6759wyw",
    },
  },
  sandbox: {
    environment: "sandbox" as const,
    token: "test_7d1e32b1778e7b822905168e91d",
    api: "https://sandbox-api.paddle.com",
    prices: {
      launch: "pri_01m8k0xd1dm24hmqqrntvbybh4",
      regular: "pri_01m98qfqhk1k5f5ztqfew6yxsc",
    },
  },
};

/** Live in production, sandbox everywhere else. */
export const PADDLE_MODE: PaddleMode = IS_PRODUCTION ? "live" : "sandbox";
export const paddle = PADDLE[PADDLE_MODE];

/** The price ID for a price kind, in this deployment's Paddle account. */
export function priceIdFor(kind: PriceKind): string {
  return paddle.prices[kind];
}

/** Which of our prices a price ID is, in this deployment's account (null for anything else). */
export function priceKindOf(priceId: string | null | undefined): PriceKind | null {
  if (priceId === paddle.prices.launch) return "launch";
  if (priceId === paddle.prices.regular) return "regular";
  return null;
}

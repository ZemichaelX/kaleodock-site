/**
 * Launch switch, in one place (round 13).
 *
 * Until the app is out, every Buy and Download trial button reads "Get the
 * launch email" and leads to the signup form; the hero, pricing and footer show
 * the form itself. Set LAUNCHED to true at launch and every button, chip and
 * line goes back to buying and downloading.
 */
export const LAUNCHED = false;

/**
 * Loops form endpoint (public by design: it is the form's own post URL). Set
 * NEXT_PUBLIC_LOOPS_FORM_URL in .env.local and in Vercel. Without it, the
 * signup form and the buttons that lead to it are hidden, so nothing breaks.
 */
export const LOOPS_FORM_URL = process.env.NEXT_PUBLIC_LOOPS_FORM_URL ?? "";

/** True when the launch email signup can show. */
export const signupOpen = !LAUNCHED && Boolean(LOOPS_FORM_URL);

/**
 * Launch day (checkout round), as "YYYY-MM-DD" in UTC, or null until the owner
 * fixes it. The launch price applies from this day for LAUNCH_WINDOW_DAYS days
 * (src/lib/pricing.ts), then the regular price. Never shown as a countdown.
 */
export const LAUNCH_DATE: string | null = null;

/**
 * Previews only: ?checkout=1 turns the checkout on before launch, so the sandbox
 * flow can be tested. In a production build this is the constant false, so the
 * switch is compiled out and can never work there.
 */
export const CHECKOUT_SWITCH_ALLOWED = process.env.NEXT_PUBLIC_KD_DEPLOY_ENV !== "production";

/** The installer behind the Download buttons. A placeholder until the real file is published. */
export const INSTALLER_URL = process.env.NEXT_PUBLIC_DOWNLOAD_URL || "https://kaleodock.com/download/KaleoDockSetup.exe";

/**
 * Server-rendered pages that describe the checkout and license flow (/thanks, the
 * legal pages' new lines): shown at launch, and on previews already. Production
 * keeps today's wording until LAUNCHED is true.
 */
export const SHOW_CHECKOUT_FLOW = LAUNCHED || CHECKOUT_SWITCH_ALLOWED;
